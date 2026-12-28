import type { FactDefinition } from "#instructions/form/types";

/**
 * Types a fact as its definition, kept as the plain data given.
 */
export function defineFact<const Definition extends FactDefinition>(
  definition: Definition,
): Definition {
  return definition;
}
