import { relateRecords } from "#tools/records/store";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  id: string,
  others: readonly string[],
): Promise<void> {
  const project = await host.loadProject();

  await relateRecords(
    project.filesystem,
    await host.loadRecordKinds(),
    id,
    others,
    async (kind) => project.loadRecordOptions(kind),
  );

  await project.settle();
}
