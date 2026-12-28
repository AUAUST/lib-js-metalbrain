import { getRunContext } from "@auaust/extendo";

import { backlog } from "#tools/records/backlog/constants";
import { readRecordIndex } from "#tools/records/store";
import type { CommandHost } from "#workflows/commands";

export default async function (host: CommandHost): Promise<void> {
  const { reporter } = getRunContext();

  const project = await host.loadProject();

  const index = await readRecordIndex(project.filesystem, backlog);

  for (const [name, { purpose, entries }] of Object.entries(index)) {
    reporter.log(
      `${name} (${entries.length})${purpose === undefined ? "" : `: ${purpose}`}`,
    );
  }
}
