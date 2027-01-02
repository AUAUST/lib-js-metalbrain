import { findRecord } from "#tools/records/store/operations/findRecord.ts";
import { listRecordIds } from "#tools/records/store/operations/listRecordIds.ts";
import { formatRecordDocument } from "#tools/records/store/utils/formatRecordDocument.ts";
import { replaceRelatedId } from "#tools/records/store/utils/replaceRelatedId.ts";
import type { Filesystem } from "#project/files";
import type { RecordKind } from "#tools/records/store/types";

async function removeRelation(
  filesystem: Filesystem,
  kinds: readonly RecordKind[],
  id: string,
  other: string,
): Promise<boolean> {
  const {
    found: { file, document, node },
  } = await findRecord(filesystem, kinds, id);

  const isRemoved = replaceRelatedId(node, other);

  if (isRemoved) {
    await filesystem.write(file, formatRecordDocument(document));
  }

  return isRemoved;
}

/**
 * Stages the removal of the relation between the entry `id` of `kinds` and each
 * of `others`, whichever names it; one of `others` may name no entry.
 *
 * @throws {Error} When `findRecord` finds no entry `id`, or neither
 * names the other.
 */
export async function unrelateRecords(
  filesystem: Filesystem,
  kinds: readonly RecordKind[],
  id: string,
  others: readonly string[],
): Promise<void> {
  const open = await listRecordIds(filesystem, kinds);

  for (const other of others) {
    const isNamed = await removeRelation(filesystem, kinds, id, other);

    const isNaming = (
      open.has(other) && (await removeRelation(filesystem, kinds, other, id))
    );

    if (!isNamed && !isNaming) {
      throw new Error(`The entries ${id} and ${other} are not related`);
    }
  }
}
