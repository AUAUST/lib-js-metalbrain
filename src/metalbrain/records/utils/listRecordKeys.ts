import type { RecordKind } from "#metalbrain/records/types";

/**
 * The keys an entry of `kind` may hold, in the order the kind writes them.
 */
export function listRecordKeys({ fields, waits }: RecordKind): string[] {
  return [
    "id",
    ...Object.keys(fields),
    ...(waits === undefined ? [] : ["wait"]),
    "created",
  ];
}
