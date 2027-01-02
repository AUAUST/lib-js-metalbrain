import { instructionDirectories } from "#instructions/constants";
import type { InstructionEntry } from "#instructions/ports";
import type { RegisteredInstruction } from "#instructions/types";

/**
 * The path of an entry's body among its package's texts, without `.md`.
 */
export function getInstructionPath(
  entry: InstructionEntry | RegisteredInstruction["entry"],
): string {
  const own = `${instructionDirectories[entry.kind]}/${entry.name}`;

  return entry.kind === "agent" ? (entry.body ?? own) : own;
}
