import { reportAgentFiles } from "#workflows/commands";
import { agentFileReports } from "#workflows/commands/constants";
import { openedProjects } from "#workflows/hosting/services/openedProjects.ts";
import { requireKnownNames } from "#workflows/hosting/utils/requireKnownNames.ts";
import type { HostedProject } from "#workflows/hosting/types";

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
