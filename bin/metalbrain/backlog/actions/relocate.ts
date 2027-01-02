import { getRunContext } from "@auaust/extendo";

import { relocateRecordSites } from "#tools/records/store";
import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  kind: WorkLogKind,
  from: string,
  to: string,
): Promise<void> {
  const { reporter } = getRunContext();

  const project = await host.loadProject();

  const relocations = await relocateRecordSites(
    project.filesystem,
    kind,
    { from, to },
    await project.loadRecordOptions(kind),
  );

  await project.settle();

  for (const { id, site, relocated } of relocations) {
    reporter.log(`${id} ${site} → ${relocated}`);
  }
}
