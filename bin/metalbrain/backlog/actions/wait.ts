import { resolveCommit } from "#tools/git";
import { setRecordWaits, type RecordWait } from "#tools/records/store";
import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

async function resolveRead(
  root: string,
  { read, ...wait }: RecordWait,
): Promise<RecordWait> {
  if (read === undefined) {
    return wait;
  }

  const commit = await resolveCommit(root, read);

  if (commit === undefined) {
    throw new Error(`"${read}" names no commit of this repository`);
  }

  return { ...wait, read: commit };
}

export default async function (
  host: CommandHost,
  kind: WorkLogKind,
  ids: readonly string[],
  wait: RecordWait | undefined,
): Promise<void> {
  const project = await host.loadProject();

  await setRecordWaits(
    project.filesystem,
    kind,
    ids,
    wait === undefined ? undefined : await resolveRead(project.root, wait),
    await project.loadRecordOptions(kind),
  );

  await project.settle();
}
