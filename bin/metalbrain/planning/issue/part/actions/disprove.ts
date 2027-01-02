import { getRunContext } from "@auaust/extendo";

import { replacePart } from "#tools/planning/drafts";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  reference: string,
  section: string,
  number: string,
  finding: string,
): Promise<void> {
  const project = await host.loadProject();

  const lines = await replacePart(
    await project.loadPlanning(),
    reference,
    { section, number },
    { finding },
  );

  await project.settle();

  for (const line of lines) {
    getRunContext().reporter.log(line);
  }
}
