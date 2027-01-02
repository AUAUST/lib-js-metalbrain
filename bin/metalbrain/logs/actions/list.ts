import { getRunContext } from "@auaust/extendo";

import {
  findNamedRecordKind,
  formatRecordDetailTree,
  formatRecordTree,
} from "#tools/records/kinds";
import {
  listRecords,
  pickRecordValues,
  readRecordRelations,
  type RecordPeriod,
} from "#tools/records/store";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  name: string,
  options: Readonly<Record<string, unknown>>,
  full: boolean,
  period: RecordPeriod,
): Promise<void> {
  const { reporter } = getRunContext();

  const kinds = await host.loadRecordKinds();

  const kind = findNamedRecordKind(kinds, name);

  const filters = Object.entries(pickRecordValues(kind, options));

  const project = await host.loadProject();

  const entries = await listRecords(
    project.filesystem,
    kind,
    undefined,
    period,
    await readRecordRelations(project.filesystem, kinds),
  );

  const records = entries
    .filter(({ entry }) => {
      return filters.every(([key, value]) => entry[key] === value);
    })
    .map((entry) => {
      return { ...entry, kind };
    });

  reporter.log(
    full ? formatRecordDetailTree(records) : formatRecordTree(records),
  );
}
