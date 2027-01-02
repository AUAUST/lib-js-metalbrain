import type { CommandDeclaration } from "@auaust/extendo";

import { defineLogGroup } from "#bin/metalbrain/logs";
import type { CommandHost } from "#workflows/commands";

/**
 * Lists the command groups of the logs the project declares, none where
 * metalbrain's own alone are known.
 */
export async function listDeclaredLogs(
  host: CommandHost,
): Promise<readonly CommandDeclaration[]> {
  const [kinds, { recordKinds }] = await Promise.all([
    host.loadHelpKinds(),
    import("#tools/records/kinds/constants"),
  ]);

  return kinds.slice(recordKinds.length).map((kind) => {
    return defineLogGroup(host, kind);
  });
}
