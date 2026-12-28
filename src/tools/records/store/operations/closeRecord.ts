import { findRecord } from "#tools/records/store/operations/findRecord.ts";
import { removeRecordEntry } from "#tools/records/store/operations/removeRecordEntry.ts";
import { replaceRecordLinks } from "#tools/records/store/operations/replaceRecordLinks.ts";
import { writeRecordIndex } from "#tools/records/store/operations/writeRecordIndex.ts";
import type { Filesystem } from "#project/files";
import type { RecordKind } from "#tools/records/store/types";

/**
 * Stages the removal of the `kind` entry `id` and of relations to it, then
 * regenerates the kind's index; closing a group's last entry removes the
 * group with its file.
 *
 * @returns The entry's current ID and group, and whether closing it
 * removed the group.
 * @throws {Error} When `findRecord` finds no entry `id`.
 */
export async function closeRecord(
  filesystem: Filesystem,
  kind: RecordKind,
  id: string,
): Promise<{ id: string; group: string; removed: boolean }> {
  const found = await findRecord(filesystem, kind, id);

  const removed = await removeRecordEntry(filesystem, found);

  await replaceRecordLinks(filesystem, kind, found.id);

  await writeRecordIndex(filesystem, kind);

  return {
    id: found.id,
    group: found.group,
    removed,
  };
}
