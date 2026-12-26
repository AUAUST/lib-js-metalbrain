import { backlog } from "#metalbrain/backlog/constants";
import { relateRecords } from "#metalbrain/records";
import type { CommandHost } from "#metalbrain/commands";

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
