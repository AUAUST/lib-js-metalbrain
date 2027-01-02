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

  const kinds = await host.loadRecordKinds();

  await updateRecord(
    project.filesystem,
    kinds,
    id,
    {
      values: pickRecordValues(findNamedRecordKind(kinds, name), options),
      unset: isArray(options.unset) ? options.unset.filter(isString) : [],
    },
    async (kind) => project.loadRecordOptions(kind),
  );

  await project.settle();
}
