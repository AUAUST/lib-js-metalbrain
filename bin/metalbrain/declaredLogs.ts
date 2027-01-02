import type { CommandDeclaration } from "@auaust/extendo";

import { defineWorkLog } from "#bin/metalbrain/backlog";
import { defineLogGroup } from "#bin/metalbrain/logs";
import type { CommandHost } from "#workflows/commands";

/**
 * Lists the command groups of the logs the project declares, none where
 * metalbrain's own alone are known.
 */
export async function listDeclaredLogs(
  host: CommandHost,
): Promise<readonly CommandDeclaration[]> {
  const [kinds, { recordKinds }, { isWorkLog }] = await Promise.all([
    host.loadHelpKinds(),
    import("#tools/records/kinds/constants"),
    import("#tools/records/logs"),
  ]);

  return kinds.slice(recordKinds.length).map((kind) => {
    return isWorkLog(kind)
      ? defineWorkLog(host, kind)
      : defineLogGroup(host, kind);
  });
}
