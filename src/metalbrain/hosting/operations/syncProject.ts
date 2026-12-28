import { writeAgentFiles } from "#metalbrain/commands";
import { agentFileParts } from "#metalbrain/commands/constants";
import { openedProjects } from "#metalbrain/hosting/services/openedProjects.ts";
import { requireKnownNames } from "#metalbrain/hosting/utils/requireKnownNames.ts";
import type { HostedProject } from "#metalbrain/hosting/types";

/**
 * Stages the agent files `project` calls for, neither formatting nor settling
 * them; nothing without a preferred agent. Creates no Claude Code settings where
 * they are missing, which `installSetup` does.
 *
 * @throws {Error} A part to write is unknown, or cannot be written.
 */
export async function syncProject(
  project: HostedProject,
  {
    parts,
    except = [],
  }: {
    /**
     * The parts to write, among `generated-rules`, `instructions`, `references`
     * and `settings`; every one the installed release has by default.
     */
    readonly parts?: readonly string[];
    /**
     * The parts to leave unwritten, as the host writes them itself; one the
     * installed release does not have is ignored.
     */
    readonly except?: readonly string[];
  } = {},
): Promise<void> {
  const named = requireKnownNames("part", agentFileParts, parts);

  await writeAgentFiles(openedProjects.read(project), {
    parts: named.filter((part) => !except.includes(part)),
  });
}
