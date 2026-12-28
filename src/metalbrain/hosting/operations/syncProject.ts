import { writeAgentFiles } from "#metalbrain/commands";
import { agentFileParts } from "#metalbrain/commands/constants";
import { openedProjects } from "#metalbrain/hosting/services/openedProjects.ts";
import { requireKnownNames } from "#metalbrain/hosting/utils/requireKnownNames.ts";
import type { HostedProject } from "#metalbrain/hosting/types";

/**
 * Stages the agent files `project` calls for, neither formatting nor settling
 * them; nothing without a preferred agent.
 *
 * @throws {Error} A part is unknown, or cannot be written.
 */
export async function syncProject(
  project: HostedProject,
  {
    parts,
    settings = false,
  }: {
    /**
     * The parts to write, among `generated-rules`, `instructions`, `references`
     * and `settings`.
     */
    readonly parts: readonly string[];
    /**
     * Creates Claude Code's settings when they are missing.
     */
    readonly settings?: boolean;
  },
): Promise<void> {
  await writeAgentFiles(openedProjects.read(project), {
    parts: requireKnownNames("part", agentFileParts, parts),
    settings,
  });
}
