import {
  resolveRecordSites,
  updateRecord,
  type RecordChanges,
} from "#tools/records/store";
import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  kind: WorkLogKind,
  id: string,
  {
    unset,
    sites,
    ...values
  }: RecordChanges<WorkLogKind["fields"]> & {
    readonly unset: readonly string[];
  },
): Promise<void> {
  const project = await host.loadProject();

  await updateRecord(
    project.filesystem,
    kind,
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
    await project.loadRecordOptions(kind),
  );

  await project.settle();
}
