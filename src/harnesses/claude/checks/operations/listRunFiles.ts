import { realpath } from "node:fs/promises";
import { join } from "node:path";

import { listCallChanges } from "#harnesses/claude/checks/operations/listCallChanges.ts";
import { readRunEdits } from "#harnesses/claude/checks/operations/readRunEdits.ts";
import { readShellCalls } from "#harnesses/claude/checks/operations/readShellCalls.ts";
import { resolveShellCalls } from "#harnesses/claude/checks/utils/resolveShellCalls.ts";
import type { ClaudeHost } from "#harnesses/claude/ports";
import type { Directory, Files } from "#types";

/**
 * The absolute paths of the uncommitted files of `checkout` that `run` changed
 * itself, from the edits and shell calls recorded under `root`.
 *
 * @throws {Error} When git fails.
 */
export async function listRunFiles(
  host: ClaudeHost,
  root: Directory,
  run: { readonly session: string; readonly agent: string },
  checkout: Directory,
): Promise<Files> {
  const [uncommitted, { edited }, calls] = await Promise.all([
    host.stampChanges(checkout),
    readRunEdits(root, run),
    readShellCalls(resolveShellCalls(root, run)),
  ]);

  const changes = await Promise.all(
    calls.map(async ({ call }) => {
      return call.checkout === checkout ? listCallChanges(host, call) : [];
    }),
  );

  const changed = new Set(changes.flat());

  const realCheckout = await realpath(checkout);

  return Object.keys(uncommitted)
    .filter((file) => {
      return changed.has(file) || edited.has(join(realCheckout, file));
    })
    .map((file) => join(checkout, file));
}
