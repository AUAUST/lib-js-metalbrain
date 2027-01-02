import { getRunContext } from "@auaust/extendo";
import { isString } from "@auaust/toolkit";

import { formatRecordDetailTree } from "#tools/records/kinds";
import {
  listRecordTaps,
  locateRecords,
  orderRecordEntry,
  readRecordRelations,
  splitRecordLinks,
} from "#tools/records/store";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  ids: readonly string[],
): Promise<void> {
  const { reporter } = getRunContext();

  const project = await host.loadProject();

  const { filesystem } = project;

  const kinds = await host.loadRecordKinds();

  // @debt a missed ID could be looked up in the record files' git history, telling a closed entry from one never recorded and printing its last state
  const { located, failures } = await locateRecords(filesystem, kinds, ids);

  const relations = await readRecordRelations(filesystem, kinds);

  const records = located.map(({ kind, found }) => {
    const { created, ...keys } = found.entry;

    const { entry, ...waiting } = splitRecordLinks(kind, keys);

    return {
      kind,
      group: found.group,
      created: isString(created) ? created : undefined,
      taps: listRecordTaps(found, found.id),
      related: relations.get(found.id) ?? [],
      ...waiting,
      entry: orderRecordEntry(kind, entry),
    };
  });

  if (records.length > 0) {
    reporter.log(formatRecordDetailTree(records));
  }

  if (failures.length > 0) {
    reporter.warn(
      ["Not printed:", ...failures.map((failure) => `- ${failure}`)].join("\n"),
    );
  }
}
