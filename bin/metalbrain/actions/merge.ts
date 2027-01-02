import { mergeRecord } from "#tools/records/store";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  removed: string,
  kept: string,
  note: string | undefined,
): Promise<void> {
  const project = await host.loadProject();

  const wordCaps = await project.loadWordCaps();

  await mergeRecord(
    project.filesystem,
    await host.loadRecordKinds(),
    {
      removed,
      kept,
    },
    {
      note,
      noteCap: wordCaps.logEntry,
      optionsOf: async (kind) => project.loadRecordOptions(kind),
    },
  );

  await project.settle();
}
