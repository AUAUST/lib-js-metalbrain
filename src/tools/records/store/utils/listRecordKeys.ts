import type { RecordKind } from "#tools/records/store/types";

/**
 * The keys an entry of `kind` may hold, in the order the kind writes them.
 */
export function listRecordKeys({
  fields,
  related,
  waits,
}: RecordKind): string[] {
  return [
    "id",
    ...Object.keys(fields),
    ...(related === true ? ["related"] : []),
    ...(waits === undefined ? [] : ["wait"]),
    "created",
  ];
}
