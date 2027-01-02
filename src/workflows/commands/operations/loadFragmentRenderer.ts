import { cache } from "@auaust/toolkit/function";

import { createFragmentRenderer, listPlacedGlobs } from "#runtimes";
import { recordKinds } from "#tools/records/kinds/constants";
import { describeLog } from "#tools/records/logs";
import { listHelpers } from "#workflows/commands/operations/listHelpers.ts";
import { loadInstructionRegistry } from "#workflows/commands/operations/loadInstructionRegistry.ts";
import { loadMetalbrainProfile } from "#workflows/commands/operations/loadMetalbrainProfile.ts";
import { loadOwnFillers } from "#workflows/commands/operations/loadOwnFillers.ts";
import { loadRecordKinds } from "#workflows/commands/operations/loadRecordKinds.ts";
import type { FragmentRenderer } from "#instructions";
import type { ProjectSource } from "#workflows/commands/ports";

async function buildRenderer(source: ProjectSource): Promise<FragmentRenderer> {
  const [
    profile,
    instructions,
    fillers,
    { instructionFiles },
    runtimes,
    kinds,
  ] = await Promise.all([
    loadMetalbrainProfile(source),
    loadInstructionRegistry(source),
    loadOwnFillers(source),
    source.loadAgents(),
    source.loadRuntimes(),
    loadRecordKinds(source),
  ]);

  return createFragmentRenderer({
    profile,
    instructions,
    fillers,
    filesystem: source.filesystem,
    logs: kinds.slice(recordKinds.length).map(describeLog),
    async listHelpers() {
      const helpers = await listHelpers(source);

      return helpers
        .filter(({ isRequired }) => isRequired)
        .map(({ name }) => name);
    },
    instructionFiles: [...instructionFiles, ...listPlacedGlobs(runtimes)],
  });
}

/**
 * The renderer of the instruction fragments of `source`'s project, built
 * once per source.
 */
export const loadFragmentRenderer = cache(buildRenderer);
