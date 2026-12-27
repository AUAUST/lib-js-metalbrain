import type {
  DocumentDefinition,
  InstructionDefinition,
} from "#metalbrain/instructions/form";
import type { FormerInstruction } from "#metalbrain/instructions/types/FormerInstruction.ts";

/**
 * An entry of the `agents.instructions` slot once read.
 */
export type InstructionContribution =
  | InstructionDefinition
  | DocumentDefinition
  | FormerInstruction;
