import { reportAgentFiles } from "#metalbrain/commands";
import { agentFileReports } from "#metalbrain/commands/constants";
import { openedProjects } from "#metalbrain/hosting/services/openedProjects.ts";
import { requireKnownNames } from "#metalbrain/hosting/utils/requireKnownNames.ts";
import type { HostedProject } from "#metalbrain/hosting/types";

/**
 * Reports what a sync of `project` found without failing, warning only on
 * what needs action.
 *
 * @throws {Error} A report is unknown.
 */
export async function reportProject(
  project: HostedProject,
  {
    reports,
  }: {
    /**
     * What to report, among `findings`, `integration`, `missing-rules` and
     * `missing-compass`; all the installed release has by default.
     */
    readonly reports?: readonly string[];
  } = {},
): Promise<void> {
  await reportAgentFiles(
    openedProjects.read(project),
    requireKnownNames("report", agentFileReports, reports),
  );
}
