import type {
  DocumentDefinition,
  FactDefinition,
  InstructionDefinition,
} from "#instructions/form";
import type { FormerInstruction } from "#instructions/types/FormerInstruction.ts";

/**
 * An entry of the `agents.instructions` slot once read.
 */
export type InstructionContribution =
  | InstructionDefinition
  | DocumentDefinition
  | FactDefinition
  | FormerInstruction;
