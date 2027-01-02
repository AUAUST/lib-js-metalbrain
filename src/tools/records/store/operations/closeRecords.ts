import { closeRecord } from "#tools/records/store/operations/closeRecord.ts";
import { findRecords } from "#tools/records/store/operations/findRecords.ts";
import { explainClosingRefusal } from "#tools/records/store/utils/explainClosingRefusal.ts";
import { throwViolations } from "#tools/records/store/utils/throwViolations.ts";
import type { Filesystem } from "#project/files";
import type { LocatedRecord, RecordKind } from "#tools/records/store/types";

/**
 * Stages the removal of every entry `givens` name, each closed as `closeRecord`
 * closes it, once `findRecords` has found all of them in `kinds`, and `event`
 * closes each of their kinds.
 *
 * @returns The closed entries, in argument order.
 * @throws {Error} When `findRecords` fails on any ID, or `explainClosingRefusal`
 * refuses `event` for a kind, staging nothing.
 */
export async function closeRecords(
  filesystem: Filesystem,
  kinds: readonly RecordKind[],
  givens: readonly string[],
  event?: string,
): Promise<readonly LocatedRecord[]> {
  const located = await findRecords(
    filesystem,
    kinds,
    givens,
    "No entry was closed:",
  );

  throwViolations(
    "No entry was closed:",
    [...new Set(located.map(({ kind }) => kind))].flatMap((kind) => {
      return explainClosingRefusal(kind, event) ?? [];
    }),
  );

  for (const { found } of located) {
    await closeRecord(filesystem, kinds, found.id);
  }

  return located;
}
