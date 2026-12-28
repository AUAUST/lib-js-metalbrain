import type { RecordFields } from "#tools/records/store/types/RecordFields.ts";
import type { RecordValues } from "#tools/records/store/types/RecordValues.ts";

/**
 * The field values replacing those of an entry of a kind declaring `Fields`: any
 * field as `RecordValues` gives it, absent or `undefined` to keep it.
 */
export type RecordChanges<Fields extends RecordFields> = {
  readonly [Key in keyof RecordValues<Fields>]?:
    RecordValues<Fields>[Key] | undefined;
};
