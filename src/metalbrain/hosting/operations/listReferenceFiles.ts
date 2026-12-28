import { listBlockMarkers } from "#foundation/blocks";
import { openedProjects } from "#metalbrain/hosting/services/openedProjects.ts";
import { listReferenceFiles as listInstructionFiles } from "#metalbrain/instructions";
import { markdownBlocks } from "#metalbrain/instructions/constants";
import { hasPreferredAgents } from "#metalbrain/runtimes";
import type { HostedProject } from "#metalbrain/hosting/types";

/**
 * The files of `project` holding `@reference` blocks; none without a
 * preferred agent.
 */
export async function listReferenceFiles(
  project: HostedProject,
): Promise<readonly string[]> {
  const { filesystem, loadAgents } = openedProjects.read(project);

  const agents = await loadAgents();

  if (!hasPreferredAgents(agents)) {
    return [];
  }

  const files = await listInstructionFiles({
    filesystem,
    instructionFiles: agents.instructionFiles,
  });

  const contents = await Promise.all(
    files.map(async (file) => {
      return { file, content: (await filesystem.read(file)) ?? "" };
    }),
  );

  return contents
    .filter(({ content }) => {
      return listBlockMarkers(content, markdownBlocks).some(
        ({ directive }) => directive === "reference",
      );
    })
    .map(({ file }) => file);
}
