import { getRunContext } from "@auaust/extendo";

import { listChangedPaths } from "#tools/git";
import { selectBacklogEntries } from "#tools/records/backlog";
import { backlog } from "#tools/records/backlog/constants";
import { formatRecordDetailTree, formatRecordTree } from "#tools/records/kinds";
import { listRecords, type RecordPeriod } from "#tools/records/store";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  category: string | undefined,
  full: boolean,
  period: RecordPeriod,
  waits: Parameters<typeof selectBacklogEntries>[2],
): Promise<void> {
  const { reporter } = getRunContext();

  const project = await host.loadProject();

  const entries = await listRecords(
    project.filesystem,
    backlog,
    category,
    period,
  );

  const selected = await selectBacklogEntries(
    project.filesystem,
    entries,
    waits,
    async (commit) => listChangedPaths(project.root, commit),
  );

  const records = selected.map((entry) => {
    return { ...entry, kind: backlog };
  });

  reporter.log(
    full ? formatRecordDetailTree(records) : formatRecordTree(records),
  );
}
