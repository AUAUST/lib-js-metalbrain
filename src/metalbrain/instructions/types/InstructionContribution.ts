import type {
  DocumentDefinition,
  FactDefinition,
  InstructionDefinition,
} from "#metalbrain/instructions/form";
import type { FormerInstruction } from "#metalbrain/instructions/types/FormerInstruction.ts";

/**
 * An entry of the `agents.instructions` slot once read.
 */
export type InstructionContribution =
  | InstructionDefinition
  | DocumentDefinition
  | FactDefinition
  | FormerInstruction;
