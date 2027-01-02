import { findRecord } from "#tools/records/store/operations/findRecord.ts";
import { writeRecordDocument } from "#tools/records/store/operations/writeRecordDocument.ts";
import { writeRecordIndex } from "#tools/records/store/operations/writeRecordIndex.ts";
import { sortRecordEntryNode } from "#tools/records/store/utils/sortRecordEntryNode.ts";
import { toRecordValue } from "#tools/records/store/utils/toRecordValue.ts";
import type { Filesystem } from "#project/files";
import type {
  RecordKind,
  RecordOptionsLoader,
} from "#tools/records/store/types";

/**
 * Stages the entry `id` of `kinds` with its fields changed, its ID, `created`,
 * taps and other fields kept as written, its keys in the kind's order, then
 * regenerates the kind's index.
 *
 * @throws {Error} When the update changes nothing or a field the kind lacks,
 * `unset` names a required one or one `values` gives, `findRecord` finds no entry
 * `id`, or the entry would break the kind's schema, staging nothing.
 */
export async function updateRecord(
  filesystem: Filesystem,
  kinds: readonly RecordKind[],
  id: string,
  {
    values: fields,
    unset,
  }: {
    /**
     * Fields to replace, each written as `addRecord` writes it.
     */
    values: Readonly<Record<string, string | readonly string[] | undefined>>;
    /**
     * Optional fields to remove.
     */
    unset: readonly string[];
  },
  optionsOf: RecordOptionsLoader,
): Promise<void> {
  const { kind, found } = await findRecord(filesystem, kinds, id);

  const unknown = Object.keys(fields).filter((key) => {
    return fields[key] !== undefined && !Object.hasOwn(kind.fields, key);
  });

  if (unknown.length > 0) {
    throw new Error(
      `The ${kind.name} entry ${id} holds no ${unknown
        .map((key) => {
          return `\`${key}\``;
        })
        .join(", ")}: expected ${Object.keys(kind.fields).join(", ")}`,
    );
  }

  const replaced = Object.entries(kind.fields).flatMap(([key, { type }]) => {
    const value = toRecordValue(type, fields[key]);

    return value === undefined ? [] : [[key, value] as const];
  });

  if (replaced.length === 0 && unset.length === 0) {
    throw new Error(
      `Nothing to update in the ${kind.name} entry ${id}: give a field to replace or unset`,
    );
  }

  for (const key of unset) {
    const type = kind.fields[key]?.type;

    if (type === undefined || type === "text") {
      throw new Error(
        `Cannot unset "${key}" of a ${kind.name} entry: expected one of ${Object.keys(
          kind.fields,
        )
          .filter((field) => kind.fields[field]?.type !== "text")
          .join(", ")}`,
      );
    }

    if (fields[key] !== undefined) {
      throw new Error(
        `Cannot both replace and unset "${key}" of the ${kind.name} entry ${id}`,
      );
    }
  }

  const { document, node } = found;

  for (const [key, value] of replaced) {
    node.set(key, document.createNode(value));
  }

  for (const key of unset) {
    node.delete(key);
  }

  sortRecordEntryNode(kind, node);

  await writeRecordDocument(filesystem, kind, found, {
    id: found.id,
    ...(await optionsOf(kind)),
  });

  await writeRecordIndex(filesystem, kind);
}
