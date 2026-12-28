import { cache } from "@auaust/toolkit/function";

import { createFragmentRenderer, listPlacedGlobs } from "#runtimes";
import { loadInstructionRegistry } from "#workflows/commands/operations/loadInstructionRegistry.ts";
import { loadMetalbrainProfile } from "#workflows/commands/operations/loadMetalbrainProfile.ts";
import { loadOwnFillers } from "#workflows/commands/operations/loadOwnFillers.ts";
import type { FragmentRenderer } from "#instructions";
import type { ProjectSource } from "#workflows/commands/ports";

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
