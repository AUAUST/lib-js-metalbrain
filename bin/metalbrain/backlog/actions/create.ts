import { createRecordGroup } from "#tools/records/store";
import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  kind: WorkLogKind,
  category: string,
  purpose: string,
): Promise<void> {
  const project = await host.loadProject();

  const { disclosure } = await project.loadRecordOptions(kind);

  await createRecordGroup(
    project.filesystem,
    kind,
    category,
    purpose,
    disclosure,
  );

  await project.settle();
}
