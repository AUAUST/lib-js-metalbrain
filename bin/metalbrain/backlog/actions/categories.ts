import { getRunContext } from "@auaust/extendo";

import { readRecordIndex } from "#tools/records/store";
import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  kind: WorkLogKind,
): Promise<void> {
  const { reporter } = getRunContext();

  const project = await host.loadProject();

  const index = await readRecordIndex(project.filesystem, kind);

  for (const [name, { purpose, entries }] of Object.entries(index)) {
    reporter.log(
      `${name} (${entries.length})${purpose === undefined ? "" : `: ${purpose}`}`,
    );
  }
}
