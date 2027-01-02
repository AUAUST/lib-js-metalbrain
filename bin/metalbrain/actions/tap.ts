import { tapRecords } from "#tools/records/store";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  ids: readonly string[],
  note: string | undefined,
): Promise<void> {
  const project = await host.loadProject();

  const { filesystem } = project;

  const wordCaps = await project.loadWordCaps();

  await tapRecords(filesystem, await host.loadRecordKinds(), ids, {
    note,
    noteCap: wordCaps.logEntry,
    optionsOf: async (kind) => project.loadRecordOptions(kind),
  });

  await project.settle();
}
