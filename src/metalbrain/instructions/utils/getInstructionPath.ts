import { instructionDirectories } from "#metalbrain/instructions/constants";
import type { InstructionEntry } from "#metalbrain/instructions/ports";

/**
 * The path of an entry's body among its package's texts, without `.md`.
 */
export function getInstructionPath(entry: InstructionEntry): string {
  const own = `${instructionDirectories[entry.kind]}/${entry.name}`;

  return entry.kind === "agent" ? (entry.body ?? own) : own;
}
