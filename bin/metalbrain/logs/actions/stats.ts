import { getRunContext } from "@auaust/extendo";

import { findLogKind } from "#tools/records/logs/lookup";
import { countRecords } from "#tools/records/store";
import type { CommandHost } from "#workflows/commands";

export default async function (host: CommandHost, name: string): Promise<void> {
  const { reporter } = getRunContext();

  const kind = findLogKind(name);

  const project = await host.loadProject();

  const counts = await countRecords(project.filesystem, kind);

  for (const { value, count, recurring } of counts) {
    reporter.log(`${count} ${value}${recurring ? " (recurring)" : ""}`);
  }
}
