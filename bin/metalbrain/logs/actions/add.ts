import { getRunContext } from "@auaust/extendo";

import { findNamedRecordKind, listMergeHints } from "#tools/records/kinds";
import { addRecord, pickRecordValues } from "#tools/records/store";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  name: string,
  options: Readonly<Record<string, unknown>>,
  keywords: readonly string[],
): Promise<void> {
  const { reporter } = getRunContext();

  const project = await host.loadProject();

  const { filesystem } = project;

  const kind = findNamedRecordKind(await host.loadRecordKinds(), name);

  const id = await addRecord(
    filesystem,
    kind,
    kind.name,
    pickRecordValues(kind, options),
    await project.loadRecordOptions(kind),
  );

  await project.settle();

  reporter.log(id);

  const hints = await listMergeHints(filesystem, kind, id, { keywords });

  for (const line of hints) {
    reporter.log(line);
  }
}
