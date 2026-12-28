import { parseRecordId } from "#tools/records/store/ids/utils/parseRecordId.ts";

/**
 * Whether `value` has a record entry ID's form, as `parseRecordId` reads it.
 */
export function isRecordId(value: string): boolean {
  return parseRecordId(value) !== undefined;
}
