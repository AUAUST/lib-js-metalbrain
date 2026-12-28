import { getRunContext } from "@auaust/extendo";

import { backlog } from "#tools/records/backlog/constants";
import { formatRecordQuestionTree } from "#tools/records/kinds";
import { listRecords } from "#tools/records/store";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  category: string | undefined,
): Promise<void> {
  const { reporter } = getRunContext();

  const project = await host.loadProject();

  const records = await listRecords(project.filesystem, backlog, category);

  reporter.log(
    formatRecordQuestionTree(
      records.map((record) => {
        return { ...record, kind: backlog };
      }),
    ),
  );
}
