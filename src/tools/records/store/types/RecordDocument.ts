import type { readRecordDocument } from "#tools/records/store/operations/readRecordDocument.ts";

/**
 * A record group file read as an editable YAML document, with its `entries` list.
 */
export type RecordDocument = Awaited<ReturnType<typeof readRecordDocument>>;
