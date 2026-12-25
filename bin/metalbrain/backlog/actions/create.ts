import { createBacklogCategory } from "#metalbrain/backlog";
import { backlog } from "#metalbrain/backlog/constants";
import type { CommandHost } from "#metalbrain/commands";

export default async function (
  host: CommandHost,
  category: string,
  purpose: string,
): Promise<void> {
  const project = await host.loadProject();

  const { disclosure } = await project.loadRecordOptions(backlog);

  await createBacklogCategory(
    project.filesystem,
    category,
    purpose,
    disclosure,
  );

  await project.settle();
}
