import { instructionDirectories } from "#instructions/constants";
import { getInstructionPath } from "#instructions/utils/getInstructionPath.ts";
import type { InstructionEntry } from "#instructions/ports";
import type { RegisteredInstruction } from "#instructions/types";

/**
 * Whether the documents an entry reads install beside a skill, itself or the one
 * whose body it shares, rather than in the folder every runtime reads.
 */
export function readsBesideSkill(
  entry: InstructionEntry | RegisteredInstruction["entry"],
): boolean {
  return getInstructionPath(entry).startsWith(
    `${instructionDirectories.skill}/`,
  );
}
