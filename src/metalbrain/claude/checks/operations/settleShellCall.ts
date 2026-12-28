import { join } from "node:path";

import { listCallChanges } from "#metalbrain/claude/checks/operations/listCallChanges.ts";
import { parseShellCall } from "#metalbrain/claude/checks/utils/parseShellCall.ts";
import { resolveShellCalls } from "#metalbrain/claude/checks/utils/resolveShellCalls.ts";
import { parseToolPayload } from "#metalbrain/claude/hooks";
import { readTextFile, writeFileAtomically } from "#metalbrain/files";
import { isRecord, isText, type HookContext } from "#metalbrain/hooks";
import type { ShellCall } from "#metalbrain/claude/checks/types";
import type { ClaudeHost } from "#metalbrain/claude/ports";

/**
 * After a run's shell call: records the files it changed, or leaves it open when
 * its command went on in the background.
 */
export async function settleShellCall(
  host: ClaudeHost,
  payload: unknown,
  { root }: HookContext,
): Promise<void> {
  const call = parseToolPayload(payload);

  const path = join(resolveShellCalls(root, call), call.toolUse);

  const content = await readTextFile(path);

  const recorded = content === undefined
    ? undefined
    : parseShellCall(content, path);

  if (recorded === undefined || "changed" in recorded || recorded.background) {
    return;
  }

  const { response } = call;

  const settled: ShellCall = (
    isRecord(response) && isText(response.backgroundTaskId)
  )
    ? { ...recorded, background: true }
    : {
        checkout: recorded.checkout,
        changed: await listCallChanges(host, recorded),
      };

  await writeFileAtomically(path, JSON.stringify(settled));
}
