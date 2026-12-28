import { getRunContext } from "@auaust/extendo";

import { releaseIssues } from "#tools/planning/drafts";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  stems: readonly string[],
): Promise<void> {
  const project = await host.loadProject();

  const planning = await project.loadPlanning();

  for (const { number, released } of await releaseIssues(planning, stems)) {
    getRunContext().reporter.log(
      `#${number}: ${released ? "released" : "not claimed"}`,
    );
  }
}
