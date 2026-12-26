import { findRecord } from "#metalbrain/records/operations/findRecord.ts";
import { findRecords } from "#metalbrain/records/operations/findRecords.ts";
import { readRecordRelations } from "#metalbrain/records/operations/readRecordRelations.ts";
import { writeRecordDocument } from "#metalbrain/records/operations/writeRecordDocument.ts";
import { addRelatedIds } from "#metalbrain/records/utils/addRelatedIds.ts";
import type { Filesystem } from "#metalbrain/files";
import type { RecordKind, RecordWriteOptions } from "#metalbrain/records/types";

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
