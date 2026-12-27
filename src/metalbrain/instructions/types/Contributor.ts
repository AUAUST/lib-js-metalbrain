import type { ExtensionShape } from "@auaust/nexus/extensions";

import type { InstructionContribution } from "#metalbrain/instructions/types/InstructionContribution.ts";

/**
 * What contributes instructions to a project, and rules of the shape `Rule`;
 * inactive when `when` is `false`.
 */
export interface Contributor<
  Rule extends { readonly name: string } = { readonly name: string },
> extends ExtensionShape<
  {
    "agents.instructions": InstructionContribution;
    "agents.rules": Rule;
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
