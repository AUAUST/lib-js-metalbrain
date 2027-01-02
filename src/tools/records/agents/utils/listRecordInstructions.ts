import { values } from "@auaust/toolkit/object";

import type { InstructionContribution } from "#instructions";

import * as rules from "#tools/records/agents/definitions/rules";
import * as sections from "#tools/records/agents/definitions/sections";
import * as skills from "#tools/records/agents/definitions/skills";

/**
 * The instructions on the backlog, the agent logs and debt markers.
 */
export function listRecordInstructions(): readonly InstructionContribution[] {
  return [...values(sections), ...values(rules), ...values(skills)];
}
