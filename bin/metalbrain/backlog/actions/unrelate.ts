import { unrelateRecords } from "#tools/records/store";
import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  kind: WorkLogKind,
  id: string,
  others: readonly string[],
): Promise<void> {
  const project = await host.loadProject();

  await unrelateRecords(project.filesystem, kind, id, others);

  await project.settle();
}
