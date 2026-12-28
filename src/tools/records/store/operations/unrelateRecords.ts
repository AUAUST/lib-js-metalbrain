import { findRecord } from "#tools/records/store/operations/findRecord.ts";
import { listRecordIds } from "#tools/records/store/operations/listRecordIds.ts";
import { formatRecordDocument } from "#tools/records/store/utils/formatRecordDocument.ts";
import { replaceRelatedId } from "#tools/records/store/utils/replaceRelatedId.ts";
import type { Filesystem } from "#project/files";
import type { RecordKind } from "#tools/records/store/types";

async function removeRelation(
  filesystem: Filesystem,
  kind: RecordKind,
  id: string,
  other: string,
): Promise<boolean> {
  const { file, document, node } = await findRecord(filesystem, kind, id);

  const isRemoved = replaceRelatedId(node, other);

  if (isRemoved) {
    await filesystem.write(file, formatRecordDocument(document));
  }

  return isRemoved;
}

/**
 * Stages the removal of the relation between the `kind` entry `id` and each of
 * `others`, whichever names it; one of `others` may name no entry.
 *
 * @throws {Error} When `findRecord` finds no entry `id`, or neither
 * names the other.
 */
export async function unrelateRecords(
  filesystem: Filesystem,
  kind: RecordKind,
  id: string,
  others: readonly string[],
): Promise<void> {
  const open = await listRecordIds(filesystem, kind);

  for (const other of others) {
    const isNamed = await removeRelation(filesystem, kind, id, other);

    const isNaming = (
      open.has(other) && (await removeRelation(filesystem, kind, other, id))
    );

    if (!isNamed && !isNaming) {
      throw new Error(
        `The ${kind.name} entries ${id} and ${other} are not related`,
      );
    }
  }
}
