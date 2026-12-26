import { backlog } from "#metalbrain/backlog/constants";
import {
  listRecordPaths,
  namesEntry,
  type ListedRecord,
} from "#metalbrain/records";
import type { Filesystem } from "#metalbrain/files";
import type { File } from "#types";

type ChangedPathLister = (
  commit: string,
) => Promise<readonly File[] | undefined>;

async function isDue(
  filesystem: Filesystem,
  { wait, entry }: ListedRecord,
  listChangedPaths: ChangedPathLister,
): Promise<boolean> {
  if (wait?.read === undefined) {
    return wait !== undefined;
  }

  const changed = await listChangedPaths(wait.read);

  const paths = listRecordPaths(backlog, entry);

  if (
    changed === undefined ||
    paths.some((path) => {
      return changed.some((file) => {
        return path === "." || file === path || file.startsWith(`${path}/`);
      });
    })
  ) {
    return true;
  }

  const existing = await Promise.all(
    paths.map(async (path) => namesEntry(filesystem, path)),
  );

  return !existing.includes(true);
}

/**
 * Those of `records` waiting on nothing with `takeable`, waiting on `waitsOn`
 * when given, and, with `due`, whose wait is to be checked again: its reason
 * rests on text alone, one of its paths changed since the commit it was read at,
 * or that commit or every path is gone.
 */
export async function selectBacklogEntries(
  filesystem: Filesystem,
  records: readonly ListedRecord[],
  {
    takeable,
    waitsOn,
    due,
  }: {
    readonly takeable: boolean;
    readonly waitsOn: string | undefined;
    readonly due: boolean;
  },
  /**
   * The files changed since a commit, `undefined` when it is unknown.
   */
  listChangedPaths: ChangedPathLister,
): Promise<ListedRecord[]> {
  const waiting = records.filter(({ wait }) => {
    return (
      (!takeable || wait === undefined) &&
      (waitsOn === undefined || wait?.on === waitsOn)
    );
  });

  if (!due) {
    return waiting;
  }

  const changes = new Map<string, ReturnType<ChangedPathLister>>();

  const verdicts = await Promise.all(
    waiting.map(async (record) => {
      return isDue(filesystem, record, async (commit) => {
        const known = changes.get(commit) ?? listChangedPaths(commit);

        changes.set(commit, known);

        return known;
      });
    }),
  );

  return waiting.filter((_record, index) => verdicts[index]);
}
