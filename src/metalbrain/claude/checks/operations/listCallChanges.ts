import type { ShellCall } from "#metalbrain/claude/checks/types";
import type { ClaudeHost } from "#metalbrain/claude/ports";
import type { File, Files } from "#types";

// @debt two agents' overlapping shell calls each count what either wrote, as nothing tells which process changed a file; tracing the command's own writes would
/**
 * The files `call` changed in its checkout, relative to it: up to now while it is
 * open, by the `stamps` its checkout's uncommitted files hold, read when left out.
 *
 * @throws {Error} When git fails.
 */
export async function listCallChanges(
  { stampChanges }: Pick<ClaudeHost, "stampChanges">,
  call: ShellCall,
  stamps?: Readonly<Record<File, string>>,
): Promise<Files> {
  if ("changed" in call) {
    return call.changed;
  }

  const { checkout, before } = call;

  const after = stamps ?? (await stampChanges(checkout));

  return Object.keys(after).filter((file) => after[file] !== before[file]);
}
