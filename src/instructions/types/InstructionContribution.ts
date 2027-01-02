import type {
  DocumentDefinition,
  FactDefinition,
  InstructionDefinition,
} from "#instructions/form";

/**
 * An entry of the `agents.instructions` slot once read.
 */
export type InstructionContribution =
  | InstructionDefinition
  | DocumentDefinition
  | FactDefinition;
