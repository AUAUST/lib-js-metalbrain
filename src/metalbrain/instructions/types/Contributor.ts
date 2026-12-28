import type { ExtensionShape } from "@auaust/nexus/extensions";

import type { AgentRuleGenerator } from "#metalbrain/instructions/ports";
import type { InstructionContribution } from "#metalbrain/instructions/types/InstructionContribution.ts";

/**
 * What contributes instructions and rule generators to a project; inactive
 * when `when` is `false`.
 */
export interface Contributor extends ExtensionShape<
  {
    "agents.instructions": InstructionContribution;
    "agents.rules": AgentRuleGenerator;
  },
  object,
  boolean
> {
  /**
   * Root of the package shipping the bodies, slash-terminated.
   */
  readonly root?: URL;
  /**
   * Whether an instruction of the package was left out unread.
   */
  readonly isPartial?: boolean;
}
