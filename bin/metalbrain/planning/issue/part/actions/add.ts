import { getRunContext } from "@auaust/extendo";

import { addPart } from "#tools/planning/drafts";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  reference: string,
  section: string,
  text: string,
): Promise<void> {
  const project = await host.loadProject();

  const lines = await addPart(
    await project.loadPlanning(),
    reference,
    section,
    text,
  );

  await project.settle();

  for (const line of lines) {
    getRunContext().reporter.log(line);
  }
}
