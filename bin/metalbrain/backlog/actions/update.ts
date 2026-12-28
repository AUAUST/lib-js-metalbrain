import { backlog } from "#tools/records/backlog/constants";
import {
  resolveRecordSites,
  updateRecord,
  type RecordChanges,
} from "#tools/records/store";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  id: string,
  {
    unset,
    sites,
    ...values
  }: RecordChanges<typeof backlog.fields> & {
    readonly unset: readonly string[];
  },
): Promise<void> {
  const project = await host.loadProject();

  await updateRecord(
    project.filesystem,
    backlog,
    id,
    {
      values: {
        ...values,
        sites: await resolveRecordSites(
          project.filesystem,
          await project.loadCitations(),
          sites,
          await project.loadReferences(),
        ),
      },
      unset,
    },
    await project.loadRecordOptions(backlog),
  );

  await project.settle();
}
