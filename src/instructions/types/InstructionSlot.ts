import type { RegisteredEntry } from "@auaust/nexus/extensions";

import type { InstructionContribution } from "#instructions/types/InstructionContribution.ts";

interface Source {
  readonly name: string;
  readonly package?: { readonly name: string };
  readonly root?: URL;
  readonly texts?: URL;
  readonly when?: unknown;
}

type Contributions = readonly RegisteredEntry<
  Source,
  InstructionContribution
>[];

/**
 * The registry of extensions, read for the instructions they contribute.
 */
export interface InstructionSlot<Scope> {
  contributions(
    slot: "agents.instructions",
    scope: Scope,
  ): Promise<Contributions>;
  registered(slot: "agents.instructions"): Contributions;
  leftOut(slot: "agents.instructions"): Contributions;
}
