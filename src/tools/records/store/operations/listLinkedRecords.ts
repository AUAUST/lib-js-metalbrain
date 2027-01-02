import { listRecords } from "#tools/records/store/operations/listRecords.ts";
import { readRecordRelations } from "#tools/records/store/operations/readRecordRelations.ts";
import type { Filesystem } from "#project/files";
import type { RecordKind, SearchedRecord } from "#tools/records/store/types";

/**
 * The entries of `kinds` related to one of `ids` or waiting on it, `ids` left out.
 */
export async function listLinkedRecords(
  filesystem: Filesystem,
  kinds: readonly RecordKind[],
  ids: readonly string[],
): Promise<SearchedRecord[]> {
  const closed = new Set<unknown>(ids);

  const relations = await readRecordRelations(filesystem, kinds);

  const listed = await Promise.all(
    kinds.map(async (kind) => {
      const records = await listRecords(
        filesystem,
        kind,
        undefined,
        {},
        relations,
      );

      return records.map((record) => {
        return { ...record, kind };
      });
    }),
  );

  return listed.flat().filter(({ entry, related, wait }) => {
    return (
      !closed.has(entry.id) &&
      (closed.has(wait?.on) || related.some(({ id }) => closed.has(id)))
    );
  });
}
