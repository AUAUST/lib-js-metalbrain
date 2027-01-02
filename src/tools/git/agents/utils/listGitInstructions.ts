import { values } from "@auaust/toolkit/object";

import type { InstructionContribution } from "#instructions";

import * as documents from "#tools/git/agents/definitions/documents";
import * as rules from "#tools/git/agents/definitions/rules";

/**
 * The instructions Git defines, then the documents it publishes.
 */
export function listGitInstructions(): readonly InstructionContribution[] {
  return [...values(rules), ...values(documents)];
}
