import { backlog } from "#tools/records/backlog/constants";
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
    backlog,
    id,
    others,
    await project.loadRecordOptions(backlog),
  );

  await project.settle();
}
