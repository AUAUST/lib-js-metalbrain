import { findNamedRecordKind } from "#tools/records/kinds";
import { moveRecords } from "#tools/records/store";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  ids: readonly string[],
  log: string | undefined,
  category: string | undefined,
): Promise<void> {
  const project = await host.loadProject();

  const kinds = await host.loadRecordKinds();

  await moveRecords(
    project.filesystem,
    kinds,
    ids,
    {
      ...(log !== undefined && { to: findNamedRecordKind(kinds, log) }),
      group: category,
    },
    async (kind) => project.loadRecordOptions(kind),
  );

  await project.settle();
}
