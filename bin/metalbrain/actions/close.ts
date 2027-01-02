import { getRunContext } from "@auaust/extendo";
import { lineEntry } from "@auaust/extendo/reports";

import {
  createRecordKindResolver,
  formatRecordTree,
} from "#tools/records/kinds";
import {
  closeRecords,
  listLinkedRecords,
  type SearchedRecord,
} from "#tools/records/store";
import type { Filesystem } from "#project/files";
import type { CommandHost } from "#workflows/commands";

async function listLinked(
  filesystem: Filesystem,
  ids: readonly string[],
  kindOf: ReturnType<typeof createRecordKindResolver>,
): Promise<SearchedRecord[]> {
  const linked = await Promise.all(
    [...new Set(ids.map(kindOf))].map(async (kind) => {
      const records = await listLinkedRecords(filesystem, kind, ids);

      return records.map((record) => {
        return { ...record, kind };
      });
    }),
  );

  return linked.flat();
}

export default async function (
  host: CommandHost,
  ids: readonly string[],
  kindName?: string,
  event?: string,
): Promise<void> {
  const { reporter } = getRunContext();

  const project = await host.loadProject();

  const { filesystem } = project;

  const kindOf = createRecordKindResolver(
    await host.loadRecordKinds(),
    kindName,
  );

  const linked = await listLinked(filesystem, ids, kindOf);

  await closeRecords(filesystem, ids, kindOf, event);

  await project.settle();

  if (linked.length === 0) {
    return;
  }

  reporter.log(
    lineEntry("Related to a closed entry or waiting on it, to check again:"),
  );

  reporter.log(formatRecordTree(linked));
}
