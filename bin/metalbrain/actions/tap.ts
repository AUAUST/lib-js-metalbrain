import { createRecordKindResolver } from "#tools/records/kinds";
import { tapRecords } from "#tools/records/store";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  ids: readonly string[],
  note: string | undefined,
  kindName: string,
): Promise<void> {
  const project = await host.loadProject();

  const { filesystem } = project;

  const wordCaps = await project.loadWordCaps();

  await tapRecords(
    filesystem,
    ids,
    createRecordKindResolver(await host.loadRecordKinds(), kindName),
    {
      note,
      noteCap: wordCaps.logEntry,
      optionsOf: (kind) => project.loadRecordOptions(kind),
    },
  );

  await project.settle();
}
