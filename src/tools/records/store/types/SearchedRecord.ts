import type { ListedRecord } from "#tools/records/store/types/ListedRecord.ts";
import type { RecordKind } from "#tools/records/store/types/RecordKind.ts";

/**
 * A listed entry searched among several kinds, with its kind.
 */
export interface SearchedRecord extends ListedRecord {
  readonly kind: RecordKind;
}
