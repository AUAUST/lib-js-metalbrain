import { describeThrown } from "#foundation/thrown";
import { findRecord } from "#tools/records/store/operations/findRecord.ts";
import type { Filesystem } from "#project/files";
import type { LocatedRecord, RecordKind } from "#tools/records/store/types";

/**
 * The entries `givens` name, in argument order, each found by `findRecord` in
 * `kinds`; an entry named twice appears once. Each ID failing yields its reason
 * in `failures` instead, a reason shared by several IDs once.
 */
export async function locateRecords(
  filesystem: Filesystem,
  kinds: readonly RecordKind[],
  givens: readonly string[],
): Promise<{
  located: readonly LocatedRecord[];
  failures: readonly string[];
}> {
  const settled = await Promise.allSettled(
    givens.map(async (given) => findRecord(filesystem, kinds, given)),
  );

  const failures = [
    ...new Set(
      settled
        .filter((result) => result.status === "rejected")
        .map(({ reason }: PromiseRejectedResult) => {
          return describeThrown(reason);
        }),
    ),
  ];

  const ids = new Set<string>();

  const located = settled.flatMap((result) => {
    if (result.status === "rejected" || ids.has(result.value.found.id)) {
      return [];
    }

    ids.add(result.value.found.id);

    return [result.value];
  });

  return { located, failures };
}
