import { createRecordId } from "#tools/records/store/operations/createRecordId.ts";
import { listRecordIds } from "#tools/records/store/operations/listRecordIds.ts";
import { readRecordDocument } from "#tools/records/store/operations/readRecordDocument.ts";
import { writeRecordDocument } from "#tools/records/store/operations/writeRecordDocument.ts";
import { writeRecordIndex } from "#tools/records/store/operations/writeRecordIndex.ts";
import { appendRecordEntry } from "#tools/records/store/utils/appendRecordEntry.ts";
import { formatRecordTime } from "#tools/records/store/utils/formatRecordTime.ts";
import { toRecordValue } from "#tools/records/store/utils/toRecordValue.ts";
import type { Filesystem } from "#project/files";
import type {
  RecordKind,
  RecordValues,
  RecordWriteOptions,
} from "#tools/records/store/types";

/**
 * Stages a new entry at the end of the `kind` group file `<group>.yml`, then
 * regenerates the kind's index: an ID of the kind none of `kinds` holds,
 * the current time as its `created`, then each field in the kind's order, a
 * one-item detail as text.
 *
 * @returns The new entry's ID.
 * @throws {Error} When the group is missing or unparsable, or the entry or its
 * group would break the kind's schema.
 */
export async function addRecord<Kind extends RecordKind>(
  filesystem: Filesystem,
  kinds: readonly RecordKind[],
  kind: Kind,
  group: string,
  values: RecordValues<Kind["fields"]>,
  options: RecordWriteOptions,
): Promise<string> {
  const record = await readRecordDocument(filesystem, kind, group);

  const id = createRecordId(kind, await listRecordIds(filesystem, kinds));

  const fields: Readonly<
    Record<string, string | readonly string[] | undefined>
  > = values;

  appendRecordEntry(kind, record, {
    id,
    created: formatRecordTime(new Date()),
    ...Object.fromEntries(
      Object.entries(kind.fields).map(([key, { type }]) => {
        return [key, toRecordValue(type, fields[key])];
      }),
    ),
  });

  await writeRecordDocument(filesystem, kind, record, { id, ...options });

  await writeRecordIndex(filesystem, kind);

  return id;
}
