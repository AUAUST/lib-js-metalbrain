import { getRunContext } from "@auaust/extendo";

import { publishIssues } from "#tools/planning/drafts";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  stems: readonly string[],
): Promise<void> {
  const project = await host.loadProject();

  const planning = await project.loadPlanning();

  const {
    lines,
    passed,
  } = await publishIssues(planning, await project.loadCitations(), stems);

  for (const line of lines) {
    getRunContext().reporter.log(line);
  }

  if (!passed) {
    process.exitCode = 1;
  }
}
