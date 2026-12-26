import { getRunContext } from "@auaust/extendo";

import { backlog } from "#metalbrain/backlog/constants";
import { formatRecordQuestionTree } from "#metalbrain/kinds";
import { listRecords } from "#metalbrain/records";
import type { CommandHost } from "#metalbrain/commands";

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
