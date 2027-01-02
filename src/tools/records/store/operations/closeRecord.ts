import { findRecord } from "#tools/records/store/operations/findRecord.ts";
import { removeRecordEntry } from "#tools/records/store/operations/removeRecordEntry.ts";
import { replaceRecordLinks } from "#tools/records/store/operations/replaceRecordLinks.ts";
import { writeRecordIndex } from "#tools/records/store/operations/writeRecordIndex.ts";
import type { Filesystem } from "#project/files";
import type { RecordKind } from "#tools/records/store/types";

/**
 * Stages the removal of the entry `id` and of relations to it in all `kinds`,
 * then regenerates the index of its kind; closing a group's last entry removes
 * the group with its file.
 *
 * @throws {Error} When `findRecord` finds no entry `id`.
 */
export async function closeRecord(
  filesystem: Filesystem,
  kinds: readonly RecordKind[],
  id: string,
): Promise<void> {
  const { kind, found } = await findRecord(filesystem, kinds, id);

  await removeRecordEntry(filesystem, found);

  await replaceRecordLinks(filesystem, kinds, id);

  await writeRecordIndex(filesystem, kind);
}
