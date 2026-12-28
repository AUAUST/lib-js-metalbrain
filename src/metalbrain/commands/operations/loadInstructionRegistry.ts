import { cache } from "@auaust/toolkit/function";

import { loadMetalbrainProfile } from "#metalbrain/commands/operations/loadMetalbrainProfile.ts";
import {
  createInstructionRegistry,
  type InstructionRegistry,
} from "#metalbrain/instructions";
import type { ProjectSource } from "#metalbrain/commands/ports";

async function buildRegistry(
  source: ProjectSource,
): Promise<InstructionRegistry> {
  const [profile, { instructions, documents = [] }] = await Promise.all([
    loadMetalbrainProfile(source),
    source.loadContributions(),
  ]);

  return createInstructionRegistry({
    profile,
    contributions: instructions,
    documents,
  });
}

/**
 * The instruction registry of `source`'s project, built once per source from
 * metalbrain's built-in entries and those contributed there.
 */
export const loadInstructionRegistry = cache(buildRegistry);
