import { instructionDirectories } from "#instructions/constants";
import { getInstructionPath } from "#instructions/utils/getInstructionPath.ts";
import type { InstructionEntry } from "#instructions/ports";

/**
 * Whether the documents an entry reads install beside a skill, itself or the one
 * whose body it shares, rather than in the folder every runtime reads.
 */
export function readsBesideSkill(entry: InstructionEntry): boolean {
  return getInstructionPath(entry).startsWith(
    `${instructionDirectories.skill}/`,
  );
}
