import { createBacklogCategory } from "#tools/records/backlog";
import { backlog } from "#tools/records/backlog/constants";
import type { CommandHost } from "#workflows/commands";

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
