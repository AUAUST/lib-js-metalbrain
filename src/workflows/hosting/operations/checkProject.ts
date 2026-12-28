import { checkAgentFiles } from "#workflows/commands";
import { openedProjects } from "#workflows/hosting/services/openedProjects.ts";
import type { CheckFailure, HostedProject } from "#workflows/hosting/types";

/**
 * Checks the agent files of `project` as staged, staging only lowered word caps,
 * and answers each check that failed, having run them all.
 */
export async function checkProject(
  project: HostedProject,
): Promise<readonly CheckFailure[]> {
  return checkAgentFiles(openedProjects.read(project), { reports: [] });
}
