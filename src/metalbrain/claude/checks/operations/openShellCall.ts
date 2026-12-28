import { join } from "node:path";

import { listCallChanges } from "#metalbrain/claude/checks/operations/listCallChanges.ts";
import { readShellCalls } from "#metalbrain/claude/checks/operations/readShellCalls.ts";
import { resolveShellCalls } from "#metalbrain/claude/checks/utils/resolveShellCalls.ts";
import { writeFileAtomically } from "#metalbrain/files";
import { resolveHookDirectory } from "#metalbrain/hooks";
import type { ShellCall } from "#metalbrain/claude/checks/types";
import type { ClaudeHost } from "#metalbrain/claude/ports";
import type { ToolPayload } from "#metalbrain/claude/types";
import type { Directory } from "#types";

/**
 * Before a run's shell call in `cwd`: records the files uncommitted in its
 * checkout, and settles the run's earlier calls no PostToolUse settled, as Claude
 * Code fires none for a failing command.
 */
export async function openShellCall(
  host: ClaudeHost,
  root: Directory,
  payload: ToolPayload,
  cwd: Directory,
): Promise<void> {
  const checkout = await host.findCheckout(resolveHookDirectory(cwd));

  if (checkout === undefined) {
    return;
  }

  const directory = resolveShellCalls(root, payload);

  const [calls, before] = await Promise.all([
    readShellCalls(directory),
    host.stampChanges(checkout.root),
  ]);

  await Promise.all(
    calls.map(async ({ path, call }) => {
      if ("changed" in call || call.background) {
        return;
      }

      const settled: ShellCall = {
        checkout: call.checkout,
        changed: await listCallChanges(
          host,
          call,
          call.checkout === checkout.root ? before : undefined,
        ),
      };

      await writeFileAtomically(path, JSON.stringify(settled));
    }),
  );

  const opened: ShellCall = {
    checkout: checkout.root,
    background: payload.input.run_in_background === true,
    before,
  };

  await writeFileAtomically(
    join(directory, payload.toolUse),
    JSON.stringify(opened),
  );
}
