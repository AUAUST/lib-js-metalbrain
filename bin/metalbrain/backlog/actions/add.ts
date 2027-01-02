import { getRunContext } from "@auaust/extendo";

import { listMergeHints } from "#tools/records/kinds";
import {
  addRecord,
  relateRecords,
  resolveRecordSites,
  type RecordChanges,
} from "#tools/records/store";
import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  kind: WorkLogKind,
  category: string,
  title: string,
  {
    keywords = [],
    related = [],
    sites,
    ...values
  }: Omit<RecordChanges<WorkLogKind["fields"]>, "title"> & {
    readonly keywords?: readonly string[] | undefined;
    readonly related?: readonly string[] | undefined;
  },
): Promise<void> {
  const { reporter } = getRunContext();

  const project = await host.loadProject();

  const { filesystem } = project;

  const kinds = await host.loadRecordKinds();

  const id = await addRecord(
    filesystem,
    kinds,
    kind,
    category,
    {
      title,
      sites: await resolveRecordSites(
        filesystem,
        await project.loadCitations(),
        sites,
        await project.loadReferences(),
      ),
      ...values,
    },
    await project.loadRecordOptions(kind),
  );

  if (related.length > 0) {
    await relateRecords(filesystem, kinds, id, related, async (log) => {
      return project.loadRecordOptions(log);
    });
  }

  await project.settle();

  reporter.log(id);

  const hints = await listMergeHints(filesystem, kind, id, { keywords });

  for (const line of hints) {
    reporter.log(line);
  }
}
