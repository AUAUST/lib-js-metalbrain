import { defined } from "@auaust/toolkit/object";

import { findRecords } from "#tools/records/store/operations/findRecords.ts";
import { tapRecord } from "#tools/records/store/operations/tapRecord.ts";
import { checkTapNote } from "#tools/records/store/utils/checkTapNote.ts";
import { formatRecordTime } from "#tools/records/store/utils/formatRecordTime.ts";
import { throwViolations } from "#tools/records/store/utils/throwViolations.ts";
import type { Filesystem } from "#project/files";
import type {
  LocatedRecord,
  RecordKind,
  RecordOptionsLoader,
} from "#tools/records/store/types";

/**
 * Stages one tap at the current time, with `note` when given, on every entry
 * `givens` name, each tapped as `tapRecord` taps it, once `findRecords` has
 * found all of them in `kinds`.
 *
 * @returns The tapped entries, in argument order.
 * @throws {Error} When the note is not one line within `noteCap` words, or
 * `findRecords` fails on any ID or a kind takes no taps, staging nothing.
 */
export async function tapRecords(
  filesystem: Filesystem,
  kinds: readonly RecordKind[],
  givens: readonly string[],
  {
    note,
    noteCap,
    optionsOf,
  }: {
    note: string | undefined;
    noteCap: number;
    optionsOf: RecordOptionsLoader;
  },
): Promise<readonly LocatedRecord[]> {
  if (note !== undefined) {
    checkTapNote(note, noteCap);
  }

  const located = await findRecords(
    filesystem,
    kinds,
    givens,
    "No entry was tapped:",
  );

  throwViolations(
    "No entry was tapped:",
    located
      .filter(({ kind }) => kind.taps !== true)
      .map(({ kind, found }) => {
        return `The ${kind.name} records take no taps: ${found.id}`;
      }),
  );

  const options = await Promise.all(
    located.map(async ({ kind }) => optionsOf(kind)),
  );

  const at = formatRecordTime(new Date());

  for (const [index, { kind, found }] of located.entries()) {
    await tapRecord(filesystem, kind, found.id, {
      at,
      ...defined({ note }),
      ...options[index],
    });
  }

  return located;
}
