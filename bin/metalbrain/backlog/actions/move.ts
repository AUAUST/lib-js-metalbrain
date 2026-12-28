import { backlog } from "#tools/records/backlog/constants";
import { moveRecord } from "#tools/records/store";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  id: string,
  category: string,
): Promise<void> {
  const project = await host.loadProject();

  await moveRecord(
    project.filesystem,
    backlog,
    id,
    category,
    await project.loadRecordOptions(backlog),
  );

  await project.settle();
}
