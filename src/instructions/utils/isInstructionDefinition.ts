import { isPlainObject } from "@auaust/toolkit";

import type { InstructionDefinition } from "#instructions/form";
import type { InstructionEntry } from "#instructions/ports";

/**
 * Whether an instruction of metalbrain's is defined, rather than an entry whose
 * text is written with markers.
 */
export function isInstructionDefinition(
  instruction: InstructionDefinition | InstructionEntry,
): instruction is InstructionDefinition {
  return "body" in instruction && isPlainObject(instruction.body);
}
