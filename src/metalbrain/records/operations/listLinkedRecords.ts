import { listRecords } from "#metalbrain/records/operations/listRecords.ts";
import type { Filesystem } from "#metalbrain/files";
import type { ListedRecord, RecordKind } from "#metalbrain/records/types";

/**
 * The entries of `kind` related to one of `ids` or waiting on it, `ids` left out.
 */
export async function listLinkedRecords(
  filesystem: Filesystem,
  kind: RecordKind,
  ids: readonly string[],
): Promise<ListedRecord[]> {
  const closed = new Set<unknown>(ids);

  const records = await listRecords(filesystem, kind);

  return records.filter(({ entry, related, wait }) => {
    return (
      !closed.has(entry.id) &&
      (closed.has(wait?.on) || related.some(({ id }) => closed.has(id)))
    );
  });
}
