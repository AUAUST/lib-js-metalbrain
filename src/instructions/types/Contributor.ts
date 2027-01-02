import type { ExtensionShape } from "@auaust/nexus/extensions";

import type {
  AgentRuleGenerator,
  LogDeclaration,
  SiteContribution,
} from "#instructions/ports";
import type { InstructionContribution } from "#instructions/types/InstructionContribution.ts";

/**
 * What contributes instructions, rule generators, sites and logs to a project;
 * inactive when `when` is `false`.
 */
export interface Contributor extends ExtensionShape<
  {
    "agents.instructions": InstructionContribution;
    "agents.rules": AgentRuleGenerator;
    "agents.sites": SiteContribution;
    "agents.logs": LogDeclaration;
  },
  object,
  boolean
> {
  /**
   * Root of the package shipping the bodies, slash-terminated.
   */
  readonly root?: URL;
  /**
   * Folder of the contributor's own texts, slash-terminated, in place of those
   * its package exports.
   */
  readonly texts?: URL;
  /**
   * Whether an instruction of the package was left out unread.
   */
  readonly isPartial?: boolean;
}
