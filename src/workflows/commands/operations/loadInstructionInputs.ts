import { hookRoots } from "#workflows/commands/constants";
import { loadFragmentRenderer } from "#workflows/commands/operations/loadFragmentRenderer.ts";
import { loadInstructionRegistry } from "#workflows/commands/operations/loadInstructionRegistry.ts";
import { loadMetalbrainProfile } from "#workflows/commands/operations/loadMetalbrainProfile.ts";
import { loadUnresolvedInstructions } from "#workflows/commands/operations/loadUnresolvedInstructions.ts";
import { loadWorkspace } from "#workflows/commands/operations/loadWorkspace.ts";
import type { ProjectSource } from "#workflows/commands/ports";
import type { InstructionInputs } from "#workflows/commands/types";

/**
 * What metalbrain's rule, skill and agent operations read of `source`'s project.
 */
export async function loadInstructionInputs(
  source: ProjectSource,
): Promise<InstructionInputs> {
  const [
    workspace,
    agents,
    { fragments },
    instructions,
    renderer,
    runtimes,
    { unread },
  ] = await Promise.all([
    loadWorkspace(source),
    source.loadAgents(),
    loadMetalbrainProfile(source),
    loadInstructionRegistry(source),
    loadFragmentRenderer(source),
    source.loadRuntimes(),
    loadUnresolvedInstructions(source),
  ]);

  return {
    workspace,
    filesystem: source.filesystem,
    agents,
    fragments,
    instructions,
    unread,
    renderer,
    runtimes,
    roots: hookRoots,
    syncCommand: source.syncCommand,
    describeOption(name) {
      return source.describeOption(name);
    },
  };
}
