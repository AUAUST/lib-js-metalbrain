import { getRunContext } from "@auaust/extendo";
import { lineEntry } from "@auaust/extendo/reports";

import { formatRecordTree } from "#tools/records/kinds";
import { closeRecords, listLinkedRecords } from "#tools/records/store";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  ids: readonly string[],
  event?: string,
): Promise<void> {
  const { reporter } = getRunContext();

  const project = await host.loadProject();

  const { filesystem } = project;

  const kinds = await host.loadRecordKinds();

  const linked = await listLinkedRecords(filesystem, kinds, ids);

  await closeRecords(filesystem, kinds, ids, event);

  await project.settle();

  if (linked.length === 0) {
    return;
  }

  reporter.log(
    lineEntry("Related to a closed entry or waiting on it, to check again:"),
  );

  reporter.log(formatRecordTree(linked));
}
