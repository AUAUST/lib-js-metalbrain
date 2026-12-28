import { cache } from "@auaust/toolkit/function";

import { loadInstructionRegistry } from "#metalbrain/commands/operations/loadInstructionRegistry.ts";
import { loadMetalbrainFacts } from "#metalbrain/commands/operations/loadMetalbrainFacts.ts";
import { loadOwnFillers } from "#metalbrain/commands/operations/loadOwnFillers.ts";
import { createFragmentRenderer, listPlacedGlobs } from "#metalbrain/runtimes";
import type { ProjectSource } from "#metalbrain/commands/ports";
import type { FragmentRenderer } from "#metalbrain/instructions";

async function buildRenderer(source: ProjectSource): Promise<FragmentRenderer> {
  const [
    facts,
    instructions,
    fillers,
    { instructionFiles },
    runtimes,
  ] = await Promise.all([
    loadMetalbrainFacts(source),
    loadInstructionRegistry(source),
    loadOwnFillers(source),
    source.loadAgents(),
    source.loadRuntimes(),
  ]);

  return createFragmentRenderer({
    facts,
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
