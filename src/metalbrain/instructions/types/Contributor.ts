import type { ExtensionShape } from "@auaust/nexus/extensions";

import type { InstructionEntry } from "#metalbrain/instructions/ports";

/**
 * What contributes instructions to a project, and rules of the shape `Rule`;
 * inactive when `when` is `false`.
 */
export interface Contributor<
  Rule extends { readonly name: string } = { readonly name: string },
> extends ExtensionShape<
  {
    "agents.instructions": InstructionEntry;
    "agents.rules": Rule;
  },
  object,
  boolean
> {
  /**
   * Root of the package shipping the bodies, slash-terminated.
   */
  readonly root?: URL;
}
