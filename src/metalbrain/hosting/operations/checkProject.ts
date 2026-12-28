import { checkAgentFiles } from "#metalbrain/commands";
import { agentFileChecks } from "#metalbrain/commands/constants";
import { openedProjects } from "#metalbrain/hosting/services/openedProjects.ts";
import { requireKnownNames } from "#metalbrain/hosting/utils/requireKnownNames.ts";
import type { CheckFailure, HostedProject } from "#metalbrain/hosting/types";

/**
 * Checks the agent files of `project` as staged, staging only lowered word caps,
 * and answers each check that failed, having run them all.
 *
 * @throws {Error} A check is unknown.
 */
export async function checkProject(
  project: HostedProject,
  {
    checks,
  }: {
    /**
     * The checks to run, among `records`, `table-cells`, `fragment-files`,
     * `citations`, `readings` and `word-caps`; every one the installed
     * release has by default.
     */
    readonly checks?: readonly string[];
  } = {},
): Promise<readonly CheckFailure[]> {
  return checkAgentFiles(openedProjects.read(project), {
    checks: requireKnownNames("check", agentFileChecks, checks),
    reports: [],
  });
}
