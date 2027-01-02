import { values } from "@auaust/toolkit/object";

import type { InstructionContribution } from "#instructions";

import * as agents from "#tools/planning/agents/definitions/agents";
import * as documents from "#tools/planning/agents/definitions/documents";
import * as rules from "#tools/planning/agents/definitions/rules";
import * as skills from "#tools/planning/agents/definitions/skills";

/**
 * The instructions planning defines, then the documents it publishes.
 */
export function listPlanningInstructions(): readonly InstructionContribution[] {
  return [
    ...values(rules),
    ...values(skills),
    ...values(agents),
    ...values(documents),
  ];
}
