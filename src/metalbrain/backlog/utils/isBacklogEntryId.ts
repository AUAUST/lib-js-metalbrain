import { backlog } from "#metalbrain/backlog/constants";
import { parseRecordId } from "#metalbrain/records";

/**
 * Whether `value` is the ID of a backlog entry, whether or not one holds it.
 */
export function isBacklogEntryId(value: string): boolean {
  return parseRecordId(value)?.namespace === backlog.namespace;
}
