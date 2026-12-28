import { getRunContext } from "@auaust/extendo";

import { backlog } from "#tools/records/backlog/constants";
import { listMergeHints } from "#tools/records/kinds";
import {
  addRecord,
  relateRecords,
  resolveRecordSites,
  type RecordChanges,
} from "#tools/records/store";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  category: string,
  title: string,
  {
    keywords = [],
    related = [],
    sites,
    ...values
  }: Omit<RecordChanges<typeof backlog.fields>, "title"> & {
    readonly keywords?: readonly string[] | undefined;
    readonly related?: readonly string[] | undefined;
  },
): Promise<void> {
  const { reporter } = getRunContext();

  const project = await host.loadProject();

  const { filesystem } = project;

  const id = await addRecord(
    filesystem,
    backlog,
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
    await project.loadRecordOptions(backlog),
  );

  if (related.length > 0) {
    await relateRecords(
      filesystem,
      backlog,
      id,
      related,
      await project.loadRecordOptions(backlog),
    );
  }

  await project.settle();

  reporter.log(id);

  const hints = await listMergeHints(filesystem, backlog, id, { keywords });

  for (const line of hints) {
    reporter.log(line);
  }
}
