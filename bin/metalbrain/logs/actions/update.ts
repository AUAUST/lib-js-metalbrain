import { isArray, isString } from "@auaust/toolkit";

import { findNamedRecordKind } from "#tools/records/kinds";
import { pickRecordValues, updateRecord } from "#tools/records/store";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  name: string,
  id: string,
  options: Readonly<Record<string, unknown>>,
): Promise<void> {
  const project = await host.loadProject();

  const kind = findNamedRecordKind(await host.loadRecordKinds(), name);

  await updateRecord(
    project.filesystem,
    kind,
    id,
    {
      values: pickRecordValues(kind, options),
      unset: isArray(options.unset) ? options.unset.filter(isString) : [],
    },
    await project.loadRecordOptions(kind),
  );

  await project.settle();
}
