import { hookRoots } from "#metalbrain/commands/constants";
import { loadFragmentRenderer } from "#metalbrain/commands/operations/loadFragmentRenderer.ts";
import { loadInstructionRegistry } from "#metalbrain/commands/operations/loadInstructionRegistry.ts";
import { loadMetalbrainProfile } from "#metalbrain/commands/operations/loadMetalbrainProfile.ts";
import { loadUnresolvedInstructions } from "#metalbrain/commands/operations/loadUnresolvedInstructions.ts";
import { loadWorkspace } from "#metalbrain/commands/operations/loadWorkspace.ts";
import type { ProjectSource } from "#metalbrain/commands/ports";
import type { InstructionInputs } from "#metalbrain/commands/types";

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
