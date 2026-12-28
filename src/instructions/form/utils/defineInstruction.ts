import type { InstructionDefinition } from "#instructions/form/types";

/**
 * Types an instruction as its definition, kept as the plain data given.
 */
export function defineInstruction<
  const Definition extends InstructionDefinition,
>(definition: Definition): Definition {
  return definition;
}
