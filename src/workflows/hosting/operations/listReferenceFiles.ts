import { listBlockMarkers } from "#foundation/blocks";
import { listReferenceFiles as listInstructionFiles } from "#instructions";
import { markdownBlocks } from "#instructions/constants";
import { hasPreferredAgents } from "#runtimes";
import { openedProjects } from "#workflows/hosting/services/openedProjects.ts";
import type { HostedProject } from "#workflows/hosting/types";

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
