import { instructionDirectories } from "#metalbrain/instructions/constants";
import { getInstructionPath } from "#metalbrain/instructions/utils/getInstructionPath.ts";
import type { InstructionEntry } from "#metalbrain/instructions/ports";

/**
 * Whether the documents an entry reads install beside a skill, itself or the one
 * whose body it shares, rather than in the folder every runtime reads.
 */
export function readsBesideSkill(entry: InstructionEntry): boolean {
  return getInstructionPath(entry).startsWith(
    `${instructionDirectories.skill}/`,
  );
}
