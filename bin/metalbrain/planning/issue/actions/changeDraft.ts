import { getRunContext } from "@auaust/extendo";

import type { PlanningHost } from "#tools/planning/host";
import type { CommandHost } from "#workflows/commands";

/**
 * Applies `change` to the drafts of the project, then prints the lines it answers.
 */
export default async function (
  host: CommandHost,
  change: (planning: PlanningHost) => Promise<readonly string[]>,
): Promise<void> {
  const project = await host.loadProject();

  const lines = await change(await project.loadPlanning());

  await project.settle();

  for (const line of lines) {
    getRunContext().reporter.log(line);
  }
}
