import { getRunContext } from "@auaust/extendo";

import { listChangedPaths } from "#tools/git";
import { selectWorkEntries } from "#tools/records/backlog";
import { formatRecordDetailTree, formatRecordTree } from "#tools/records/kinds";
import { listRecords, type RecordPeriod } from "#tools/records/store";
import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  kind: WorkLogKind,
  category: string | undefined,
  full: boolean,
  period: RecordPeriod,
  waits: Parameters<typeof selectWorkEntries>[3],
): Promise<void> {
  const { reporter } = getRunContext();

  const project = await host.loadProject();

  const entries = await listRecords(project.filesystem, kind, category, period);

  const selected = await selectWorkEntries(
    project.filesystem,
    kind,
    entries,
    waits,
    async (commit) => listChangedPaths(project.root, commit),
  );

  const records = selected.map((entry) => {
    return { ...entry, kind };
  });

  reporter.log(
    full ? formatRecordDetailTree(records) : formatRecordTree(records),
  );
}
