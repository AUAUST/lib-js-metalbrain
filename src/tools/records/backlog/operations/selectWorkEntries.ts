import {
  isRecordId,
  listRecordPaths,
  listRecords,
  namesEntry,
  type ListedRecord,
  type RecordKind,
} from "#tools/records/store";
import type { Filesystem } from "#project/files";
import type { File } from "#types";

type ChangedPathLister = (
  commit: string,
) => Promise<readonly File[] | undefined>;

/**
 * Whether the entry `id` awaits is closed, or the entries awaited from it on
 * wait on one another, so that none can come first.
 */
function isAwaitedGone(
  id: string,
  waits: ReadonlyMap<unknown, string | undefined>,
): boolean {
  const met = new Set<string>();

  let current: string | undefined = id;

  while (current !== undefined && isRecordId(current)) {
    if (met.has(current)) {
      return true;
    }

    met.add(current);

    current = waits.get(current);
  }

  return !waits.has(id);
}

async function hasSiteChanged(
  filesystem: Filesystem,
  kind: RecordKind,
  { entry }: ListedRecord,
  read: string,
  listChangedPaths: ChangedPathLister,
): Promise<boolean> {
  const changed = await listChangedPaths(read);

  const paths = listRecordPaths(kind, entry);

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
 * Those of `records`, entries of `kind`, waiting on nothing with `takeable`, on
 * `waitsOn` when given, and, with `due`, whose wait is to be checked again: the
 * entry it awaits is in none of `kinds`, or awaits it in turn; the reason of any
 * other wait rests on text alone; or a path changed since the commit it was read
 * at, or that commit or every path is gone.
 */
export async function selectWorkEntries(
  filesystem: Filesystem,
  kinds: readonly RecordKind[],
  kind: RecordKind,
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

  const open = await Promise.all(
    kinds.map(async (log) => listRecords(filesystem, log)),
  );

  const waits = new Map(
    open.flat().map(({ entry, wait }) => {
      return [entry.id, wait?.on];
    }),
  );

  const verdicts = await Promise.all(
    waiting.map(async (record) => {
      const { wait } = record;

      if (wait === undefined) {
        return false;
      }

      const isEntry = isRecordId(wait.on);

      if (isEntry && isAwaitedGone(wait.on, waits)) {
        return true;
      }

      if (wait.read === undefined) {
        return !isEntry;
      }

      return hasSiteChanged(
        filesystem,
        kind,
        record,
        wait.read,
        async (commit) => {
          const known = changes.get(commit) ?? listChangedPaths(commit);

          changes.set(commit, known);

          return known;
        },
      );
    }),
  );

  return waiting.filter((_record, index) => verdicts[index]);
}
