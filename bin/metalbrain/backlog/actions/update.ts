import {
  resolveRecordSites,
  updateRecord,
  type RecordChanges,
} from "#tools/records/store";
import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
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
    await host.loadRecordKinds(),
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
    async (kind) => project.loadRecordOptions(kind),
  );

  await project.settle();
}
