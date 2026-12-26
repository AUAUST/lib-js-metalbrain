import { isArray, isString } from "@auaust/toolkit";

import { findRecord } from "#metalbrain/records/operations/findRecord.ts";
import { removeRecordEntry } from "#metalbrain/records/operations/removeRecordEntry.ts";
import { replaceRecordLinks } from "#metalbrain/records/operations/replaceRecordLinks.ts";
import { writeRecordDocument } from "#metalbrain/records/operations/writeRecordDocument.ts";
import { writeRecordIndex } from "#metalbrain/records/operations/writeRecordIndex.ts";
import { addRelatedIds } from "#metalbrain/records/utils/addRelatedIds.ts";
import { appendRecordTaps } from "#metalbrain/records/utils/appendRecordTaps.ts";
import { checkTapNote } from "#metalbrain/records/utils/checkTapNote.ts";
import { formatRecordTime } from "#metalbrain/records/utils/formatRecordTime.ts";
import { listRecordTaps } from "#metalbrain/records/utils/listRecordTaps.ts";
import type { Filesystem } from "#metalbrain/files";
import type { RecordKind, RecordWriteOptions } from "#metalbrain/records/types";

/**
 * Stages the removal of the `kind` entry `removed` and a tap at the current
 * time on the entry `kept`, which keeps its `created` and receives the removed
 * entry's taps and links but its wait; the tap's note is `note`, otherwise the
 * removed entry's `title` field on one line. Then regenerates the kind's index.
 *
 * @throws {Error} When the kind takes no taps, `note` is not one line within
 * `noteCap` words, `findRecord` finds either entry not, both name one entry,
 * or the kept entry or the note breaks what `writeRecordDocument` checks,
 * staging nothing.
 */
export async function mergeRecord(
  filesystem: Filesystem,
  kind: RecordKind,
  { removed, kept }: { removed: string; kept: string },
  {
    note,
    noteCap,
    ...options
  }: { note: string | undefined; noteCap: number } & RecordWriteOptions,
): Promise<void> {
  if (kind.taps !== true) {
    throw new Error(`The ${kind.name} records take no taps, so none merge`);
  }

  if (note !== undefined) {
    checkTapNote(note, noteCap);
  }

  const source = await findRecord(filesystem, kind, removed);

  const target = await findRecord(filesystem, kind, kept);

  if (source.id === target.id) {
    throw new Error(
      `The ${kind.name} entry ${source.id} cannot merge into itself`,
    );
  }

  const title = kind.title === undefined ? undefined : source.entry[kind.title];

  const tapNote = (
    note ??
    (isString(title) ? title.replaceAll(/\s+/gu, " ").trim() : undefined)
  );

  const carried = listRecordTaps(source, source.id);

  await removeRecordEntry(filesystem, source);

  await replaceRecordLinks(filesystem, kind, source.id, target.id);

  const current = await findRecord(filesystem, kind, target.id);

  const { related } = source.entry;

  addRelatedIds(
    kind,
    current,
    isArray(related) ? related.filter(isString) : [],
  );

  appendRecordTaps(current, [
    ...carried.map((tap) => {
      return { ...tap, id: current.id };
    }),
    {
      id: current.id,
      at: formatRecordTime(new Date()),
      ...(tapNote !== undefined && tapNote !== "" && { note: tapNote }),
    },
  ]);

  await writeRecordDocument(filesystem, kind, current, {
    id: current.id,
    ...(tapNote !== undefined && {
      addition: { name: "tap note", text: tapNote },
    }),
    ...options,
  });

  await writeRecordIndex(filesystem, kind);
}
