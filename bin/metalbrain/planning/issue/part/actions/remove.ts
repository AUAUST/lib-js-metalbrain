import { getRunContext } from "@auaust/extendo";

import { removePart } from "#tools/planning/drafts";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  reference: string,
  section: string,
  number: string,
  options: {
    readonly mergedInto?: string | undefined;
    readonly dropped?: string | undefined;
  },
): Promise<void> {
  const project = await host.loadProject();

  const lines = await removePart(
    await project.loadPlanning(),
    reference,
    { section, number },
    options,
  );

  await project.settle();

  for (const line of lines) {
    getRunContext().reporter.log(line);
  }
}
