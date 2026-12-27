import { stampUncommittedFiles } from "#metalbrain/git";
import type { ShellCall } from "#metalbrain/claude/checks/types";
import type { Files } from "#types";

// @debt two agents' overlapping shell calls each count what either wrote, as nothing tells which process changed a file; tracing the command's own writes would
/**
 * The files `call` changed in its checkout, relative to it: up to now
 * while it is open.
 *
 * @throws {Error} When git fails.
 */
export async function listCallChanges(call: ShellCall): Promise<Files> {
  if ("changed" in call) {
    return call.changed;
  }

  const { checkout, before } = call;

  const after = await stampUncommittedFiles(checkout);

  return Object.keys(after).filter((file) => after[file] !== before[file]);
}
