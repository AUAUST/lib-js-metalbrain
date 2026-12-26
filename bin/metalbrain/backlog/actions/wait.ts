import { backlog } from "#metalbrain/backlog/constants";
import { resolveCommit } from "#metalbrain/git";
import { setRecordWaits, type RecordWait } from "#metalbrain/records";
import type { CommandHost } from "#metalbrain/commands";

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
  ids: readonly string[],
  wait: RecordWait | undefined,
): Promise<void> {
  const project = await host.loadProject();

  await setRecordWaits(
    project.filesystem,
    backlog,
    ids,
    wait === undefined ? undefined : await resolveRead(project.root, wait),
    await project.loadRecordOptions(backlog),
  );

  await project.settle();
}
