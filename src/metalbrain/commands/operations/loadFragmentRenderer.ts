import { cache } from "@auaust/toolkit/function";

import { loadInstructionRegistry } from "#metalbrain/commands/operations/loadInstructionRegistry.ts";
import { loadMetalbrainProfile } from "#metalbrain/commands/operations/loadMetalbrainProfile.ts";
import { loadOwnFillers } from "#metalbrain/commands/operations/loadOwnFillers.ts";
import { createFragmentRenderer, listPlacedGlobs } from "#metalbrain/runtimes";
import type { ProjectSource } from "#metalbrain/commands/ports";
import type { FragmentRenderer } from "#metalbrain/instructions";

async function buildRenderer(source: ProjectSource): Promise<FragmentRenderer> {
  const [
    profile,
    instructions,
    fillers,
    { instructionFiles },
    runtimes,
  ] = await Promise.all([
    loadMetalbrainProfile(source),
    loadInstructionRegistry(source),
    loadOwnFillers(source),
    source.loadAgents(),
    source.loadRuntimes(),
  ]);

  return createFragmentRenderer({
    profile,
    instructions,
    fillers,
    filesystem: source.filesystem,
    instructionFiles: [...instructionFiles, ...listPlacedGlobs(runtimes)],
  });
}

/**
 * The renderer of the instruction fragments of `source`'s project, built
 * once per source.
 */
export const loadFragmentRenderer = cache(buildRenderer);
