import type { RegisteredEntry } from "@auaust/nexus/extensions";

import type { InstructionEntry } from "#metalbrain/instructions/ports";

interface Source {
  readonly name: string;
  readonly root?: URL;
  readonly when?: unknown;
}

type Contributions = readonly RegisteredEntry<Source, InstructionEntry>[];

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
