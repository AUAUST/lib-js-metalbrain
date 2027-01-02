import type { FoundRecord } from "#tools/records/store/types/FoundRecord.ts";
import type { RecordKind } from "#tools/records/store/types/RecordKind.ts";

/**
 * An entry found from its ID, and the kind holding it.
 */
export interface LocatedRecord {
  readonly kind: RecordKind;
  readonly found: FoundRecord;
}
