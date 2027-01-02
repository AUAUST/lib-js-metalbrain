import { findNamedRecordKind } from "#tools/records/kinds";
import { mergeRecord } from "#tools/records/store";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  removed: string,
  kept: string,
  note: string | undefined,
  kindName: string,
): Promise<void> {
  const project = await host.loadProject();

  const wordCaps = await project.loadWordCaps();

  const kind = findNamedRecordKind(await host.loadRecordKinds(), kindName);

  await mergeRecord(
    project.filesystem,
    kind,
    {
      removed,
      kept,
    },
    {
      note,
      noteCap: wordCaps.logEntry,
      ...(await project.loadRecordOptions(kind)),
    },
  );

  await project.settle();
}
