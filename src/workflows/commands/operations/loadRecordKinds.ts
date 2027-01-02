import { listRecordKinds } from "#tools/records/kinds";
import { commandNames, ownPaths } from "#workflows/commands/constants";
import type { RecordKind } from "#tools/records/store";
import type { ProjectSource } from "#workflows/commands/ports";

/**
 * Metalbrain's own record kinds and those `source`'s project declares.
 *
 * @throws {Error} When a declaration takes what another log, a command or
 * metalbrain's other files hold.
 */
export async function loadRecordKinds(
  source: Pick<ProjectSource, "loadAgents">,
): Promise<readonly RecordKind[]> {
  const { logs = [] } = await source.loadAgents();

  return listRecordKinds(logs, { names: commandNames, paths: ownPaths });
}
