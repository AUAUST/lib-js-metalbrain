import { checkAgentFiles } from "#workflows/commands";
import { openedProjects } from "#workflows/hosting/services/openedProjects.ts";
import type { CheckFailure, HostedProject } from "#workflows/hosting/types";

/**
 * Checks the agent records of `project` alone, as staged, answering what
 * `checkProject` answers on them without loading any instruction.
 */
export async function checkRecords(
  project: HostedProject,
): Promise<readonly CheckFailure[]> {
  return checkAgentFiles(openedProjects.read(project), {
    checks: ["records"],
    reports: [],
  });
}
