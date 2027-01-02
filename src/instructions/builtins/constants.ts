import { freeze } from "@auaust/toolkit/object";

import type { InstructionEntry } from "#instructions/ports";

/**
 * The order of the built-in sections in an instruction file, by their modules.
 */
export const sectionOrder = freeze([
  "compass",
  "definitions",
  "instructionMaintenance",
  "writing",
  "precedence",
  "analysis",
  "decisionProtocol",
  "shell",
  "implementation",
] as const);

/**
 * The built-in instructions a release offered and later ones removed on purpose,
 * planning's and documents included; one renamed states `formerNames` instead.
 */
export const removedInstructions: readonly {
  readonly kind: InstructionEntry["kind"] | "document";
  readonly name: string;
}[] = freeze([]);
