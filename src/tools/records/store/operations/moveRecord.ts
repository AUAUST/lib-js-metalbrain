import { findRecord } from "#tools/records/store/operations/findRecord.ts";
import { readRecordDocument } from "#tools/records/store/operations/readRecordDocument.ts";
import { removeRecordEntry } from "#tools/records/store/operations/removeRecordEntry.ts";
import { writeRecordDocument } from "#tools/records/store/operations/writeRecordDocument.ts";
import { writeRecordIndex } from "#tools/records/store/operations/writeRecordIndex.ts";
import { appendRecordEntry } from "#tools/records/store/utils/appendRecordEntry.ts";
import { appendRecordTaps } from "#tools/records/store/utils/appendRecordTaps.ts";
import { removeRecordTaps } from "#tools/records/store/utils/removeRecordTaps.ts";
import type { Filesystem } from "#project/files";
import type {
  GroupedRecordKind,
  RecordWriteOptions,
} from "#tools/records/store/types";

/**
 * Stages the `kind` entry `id`, its ID, `created` and taps kept, at the end
 * of the group file `<group>.yml`, then its removal from its current group as
 * `closeRecord` does, then regenerates the kind's index.
 *
 * @returns The entry's former group, and whether moving it removed that group.
 * @throws {Error} When `findRecord` finds no entry `id`, the entry already
 * belongs to `group`, `group` is missing, or the entry would break the kind's
 * schema there, staging nothing.
 */
export async function moveRecord(
  filesystem: Filesystem,
  kind: GroupedRecordKind,
  id: string,
  group: string,
  options: RecordWriteOptions,
): Promise<{ group: string; removed: boolean }> {
  const found = await findRecord(filesystem, kind, id);

  if (found.group === group) {
    throw new Error(
      `The ${kind.name} entry ${found.id} already belongs to ${group}`,
    );
  }

  const target = await readRecordDocument(filesystem, kind, group);

  appendRecordEntry(kind, target, found.entry);

  appendRecordTaps(target, removeRecordTaps(found, found.id));

  await writeRecordDocument(filesystem, kind, target, {
    id: found.id,
    ...options,
  });

  const removed = await removeRecordEntry(filesystem, found);

  await writeRecordIndex(filesystem, kind);

  return {
    group: found.group,
    removed,
  };
}
