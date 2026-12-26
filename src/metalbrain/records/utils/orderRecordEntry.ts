import { listRecordKeys } from "#metalbrain/records/utils/listRecordKeys.ts";
import type { RecordKind } from "#metalbrain/records/types";

/**
 * `entry`'s defined keys as `kind` orders them: `id`, its fields, its wait,
 * `created`, so entries appended apart close on different lines for a union
 * merge, then keys the kind lacks.
 */
export function orderRecordEntry(
  kind: RecordKind,
  entry: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  const declared = listRecordKeys(kind);

  return Object.fromEntries([
    ...declared.flatMap((key) => {
      return entry[key] === undefined ? [] : [[key, entry[key]] as const];
    }),
    ...Object.entries(entry).filter(([key]) => !declared.includes(key)),
  ]);
}
