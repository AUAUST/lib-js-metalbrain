import { findRecord } from "#tools/records/store/operations/findRecord.ts";
import { findRecords } from "#tools/records/store/operations/findRecords.ts";
import { readRecordRelations } from "#tools/records/store/operations/readRecordRelations.ts";
import { writeRecordDocument } from "#tools/records/store/operations/writeRecordDocument.ts";
import { addRelatedIds } from "#tools/records/store/utils/addRelatedIds.ts";
import type { Filesystem } from "#project/files";
import type {
  RecordKind,
  RecordOptionsLoader,
} from "#tools/records/store/types";

/**
 * Stages the entry `id` of `kinds` naming each of `others` as related, those
 * either side already names left as they are.
 *
 * @throws {Error} When its kind relates no entries, an ID names no entry, or
 * `others` holds `id`.
 */
export async function relateRecords(
  filesystem: Filesystem,
  kinds: readonly RecordKind[],
  id: string,
  others: readonly string[],
  optionsOf: RecordOptionsLoader,
): Promise<void> {
  if (others.includes(id)) {
    throw new Error(`The entry ${id} cannot relate to itself`);
  }

  await findRecords(filesystem, kinds, [id, ...others], "Nothing related:");

  const { kind, found } = await findRecord(filesystem, kinds, id);

  if (kind.related !== true) {
    throw new Error(`The ${kind.name} records relate no entries`);
  }

  const relations = await readRecordRelations(filesystem, kinds);

  const known = new Set(relations.get(id)?.map((relation) => relation.id));

  addRelatedIds(
    kind,
    found,
    others.filter((other) => !known.has(other)),
  );

  await writeRecordDocument(filesystem, kind, found, {
    id,
    ...(await optionsOf(kind)),
  });
}
