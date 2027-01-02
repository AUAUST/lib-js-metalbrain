import { isArray, isString } from "@auaust/toolkit";

import { findRecord } from "#tools/records/store/operations/findRecord.ts";
import { removeRecordEntry } from "#tools/records/store/operations/removeRecordEntry.ts";
import { replaceRecordLinks } from "#tools/records/store/operations/replaceRecordLinks.ts";
import { writeRecordDocument } from "#tools/records/store/operations/writeRecordDocument.ts";
import { writeRecordIndex } from "#tools/records/store/operations/writeRecordIndex.ts";
import { addRelatedIds } from "#tools/records/store/utils/addRelatedIds.ts";
import { appendRecordTaps } from "#tools/records/store/utils/appendRecordTaps.ts";
import { checkTapNote } from "#tools/records/store/utils/checkTapNote.ts";
import { formatRecordTime } from "#tools/records/store/utils/formatRecordTime.ts";
import { listRecordTaps } from "#tools/records/store/utils/listRecordTaps.ts";
import type { Filesystem } from "#project/files";
import type {
  RecordKind,
  RecordOptionsLoader,
} from "#tools/records/store/types";

/**
 * Stages the removal of the entry `removed` and a tap at the current time on
 * the entry `kept`, which keeps its `created` and receives the removed entry's
 * taps and links but its wait; the tap's note is `note`, otherwise the removed
 * entry's `title` field on one line. Links to it in all `kinds` then name the
 * kept one, and the index of their kind is regenerated.
 *
 * @throws {Error} When the kind takes no taps, `note` is not one line within
 * `noteCap` words, `findRecord` finds either entry not, both name one entry,
 * two kinds hold them, the kind keeps its groups apart and they are in two,
 * or the kept entry or the note breaks what `writeRecordDocument` checks,
 * staging nothing.
 */
export async function mergeRecord(
  filesystem: Filesystem,
  kinds: readonly RecordKind[],
  { removed, kept }: { removed: string; kept: string },
  {
    note,
    noteCap,
    optionsOf,
  }: {
    note: string | undefined;
    noteCap: number;
    optionsOf: RecordOptionsLoader;
  },
): Promise<void> {
  if (note !== undefined) {
    checkTapNote(note, noteCap);
  }

  const { kind, found: source } = await findRecord(filesystem, kinds, removed);

  const {
    kind: keptKind,
    found: target,
  } = await findRecord(filesystem, kinds, kept);

  if (kind.name !== keptKind.name) {
    throw new Error(
      `Entries merge only within one log: ${source.id} is in ${kind.name}, ${target.id} in ${keptKind.name}`,
    );
  }

  if (kind.taps !== true) {
    throw new Error(`The ${kind.name} records take no taps, so none merge`);
  }

  if (source.id === target.id) {
    throw new Error(
      `The ${kind.name} entry ${source.id} cannot merge into itself`,
    );
  }

  if (kind.groupsApart === true && source.group !== target.group) {
    throw new Error(
      `The ${kind.name} entries merge only within one group: ${source.id} is in ${source.group}, ${target.id} in ${target.group}`,
    );
  }

  const title = kind.title === undefined ? undefined : source.entry[kind.title];

  const tapNote = (
    note ??
    (isString(title) ? title.replaceAll(/\s+/gu, " ").trim() : undefined)
  );

  const carried = listRecordTaps(source, source.id);

  await removeRecordEntry(filesystem, source);

  await replaceRecordLinks(filesystem, kinds, source.id, target.id);

  const { found: current } = await findRecord(filesystem, [kind], target.id);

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
    ...(await optionsOf(kind)),
  });

  await writeRecordIndex(filesystem, kind);
}
