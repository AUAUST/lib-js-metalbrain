import { findRecord } from "#tools/records/store/operations/findRecord.ts";
import { findRecords } from "#tools/records/store/operations/findRecords.ts";
import { readRecordRelations } from "#tools/records/store/operations/readRecordRelations.ts";
import { writeRecordDocument } from "#tools/records/store/operations/writeRecordDocument.ts";
import { addRelatedIds } from "#tools/records/store/utils/addRelatedIds.ts";
import type { Filesystem } from "#project/files";
import type {
  RecordKind,
  RecordWriteOptions,
} from "#tools/records/store/types";

/**
 * Stages the `kind` entry `id` naming each of `others` as related, those either
 * side already names left as they are.
 *
 * @throws {Error} When the kind relates no entries, an ID names no entry, or
 * `others` holds `id`.
 */
export async function relateRecords(
  filesystem: Filesystem,
  kind: RecordKind,
  id: string,
  others: readonly string[],
  options: RecordWriteOptions,
): Promise<void> {
  if (kind.related !== true) {
    throw new Error(`The ${kind.name} records relate no entries`);
  }

  if (others.includes(id)) {
    throw new Error(`The ${kind.name} entry ${id} cannot relate to itself`);
  }

  await findRecords(
    filesystem,
    [id, ...others],
    () => {
      return kind;
    },
    "Nothing related:",
  );

  const relations = await readRecordRelations(filesystem, kind);

  const known = new Set(relations.get(id)?.map((relation) => relation.id));

  const found = await findRecord(filesystem, kind, id);

  addRelatedIds(
    kind,
    found,
    others.filter((other) => !known.has(other)),
  );

  await writeRecordDocument(filesystem, kind, found, { id, ...options });
}
