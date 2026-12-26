import { getRunContext } from "@auaust/extendo";

import { selectBacklogEntries } from "#metalbrain/backlog";
import { backlog } from "#metalbrain/backlog/constants";
import { listChangedPaths } from "#metalbrain/git";
import { formatRecordDetailTree, formatRecordTree } from "#metalbrain/kinds";
import { listRecords, type RecordPeriod } from "#metalbrain/records";
import type { CommandHost } from "#metalbrain/commands";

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
