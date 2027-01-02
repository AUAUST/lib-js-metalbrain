import { getRunContext } from "@auaust/extendo";

import { findNamedRecordKind } from "#tools/records/kinds";
import { countRecords } from "#tools/records/store";
import type { CommandHost } from "#workflows/commands";

export default async function (host: CommandHost, name: string): Promise<void> {
  const { reporter } = getRunContext();

  const kind = findNamedRecordKind(await host.loadRecordKinds(), name);

  const { groupBy } = kind;

  if (groupBy === undefined) {
    throw new Error(`The ${name} log counts its entries by no field`);
  }

  const project = await host.loadProject();

  const counts = await countRecords(project.filesystem, {
    ...kind,
    groupBy,
  });

  for (const { value, count, recurring } of counts) {
    reporter.log(`${count} ${value}${recurring ? " (recurring)" : ""}`);
  }
}
