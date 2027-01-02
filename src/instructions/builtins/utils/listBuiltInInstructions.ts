import { values } from "@auaust/toolkit/object";

import { sectionOrder } from "#instructions/builtins/constants";
import type { InstructionDefinition } from "#instructions/form";

import * as agents from "#instructions/builtins/definitions/agents";
import * as rules from "#instructions/builtins/definitions/rules";
import * as sections from "#instructions/builtins/definitions/sections";
import * as skills from "#instructions/builtins/definitions/skills";

/**
 * The instructions metalbrain defines itself, its sections in their order.
 */
export function listBuiltInInstructions(): readonly InstructionDefinition[] {
  return [
    ...sectionOrder.map((name) => sections[name]),
    ...values(rules),
    ...values(skills),
    ...values(agents),
  ];
}
