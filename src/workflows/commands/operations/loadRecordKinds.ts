import { listRecordKinds } from "#tools/records/kinds";
import { commandNames, ownPaths } from "#workflows/commands/constants";
import type { RecordKind } from "#tools/records/store";
import type { ProjectSource } from "#workflows/commands/ports";

/**
 * Metalbrain's own record kinds, then those the config of `source`'s project and
 * the packages it lists declare.
 *
 * @throws {Error} When a declaration takes what another log, a command or
 * metalbrain's other files hold.
 */
export async function loadRecordKinds(
  source: Pick<ProjectSource, "loadAgents" | "loadContributedLogs">,
): Promise<readonly RecordKind[]> {
  const [
    { logs = [] },
    contributed,
  ] = await Promise.all([source.loadAgents(), source.loadContributedLogs()]);

  const stated = logs.map((declaration) => {
    return { declaration };
  });

  return listRecordKinds([...stated, ...contributed], {
    names: commandNames,
    paths: ownPaths,
  });
}
