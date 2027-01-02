import { getRunContext } from "@auaust/extendo";

import { formatRecordQuestionTree } from "#tools/records/kinds";
import { listRecords } from "#tools/records/store";
import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  kind: WorkLogKind,
  category: string | undefined,
): Promise<void> {
  const { reporter } = getRunContext();

  const project = await host.loadProject();

  const records = await listRecords(project.filesystem, kind, category);

  reporter.log(
    formatRecordQuestionTree(
      records.map((record) => {
        return { ...record, kind };
      }),
    ),
  );
}
