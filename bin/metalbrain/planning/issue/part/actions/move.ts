import { getRunContext } from "@auaust/extendo";

import { movePart } from "#tools/planning/drafts";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  reference: string,
  section: string,
  number: string,
  {
    to,
    section: into,
  }: {
    readonly to?: string | undefined;
    readonly section?: string | undefined;
  },
): Promise<void> {
  const project = await host.loadProject();

  const lines = await movePart(
    await project.loadPlanning(),
    reference,
    { section, number },
    { issue: to, section: into },
  );

  await project.settle();

  for (const line of lines) {
    getRunContext().reporter.log(line);
  }
}
