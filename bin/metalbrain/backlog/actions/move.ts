import { moveRecord } from "#tools/records/store";
import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  kind: WorkLogKind,
  id: string,
  category: string,
): Promise<void> {
  const project = await host.loadProject();

  await moveRecord(
    project.filesystem,
    kind,
    id,
    category,
    await project.loadRecordOptions(kind),
  );

  await project.settle();
}
