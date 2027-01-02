import type { RecordKind } from "#tools/records/store/types/RecordKind.ts";
import type { RecordWriteOptions } from "#tools/records/store/types/RecordWriteOptions.ts";

/**
 * Loads what an entry of `kind` is checked against, for a write learning its log
 * only once it has found the entry.
 */
export type RecordOptionsLoader = (
  kind: RecordKind,
) => Promise<RecordWriteOptions>;
