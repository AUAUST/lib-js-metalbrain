import { check, pipe, string } from "valibot";

import { isRecordId } from "#tools/records/store/ids/utils/isRecordId.ts";

/**
 * The schema of an entry ID of any namespace, as an entry moved to another
 * log keeps its own.
 */
export function createRecordIdSchema() {
  return pipe(
    string(),
    check(isRecordId, "expected an ID as <prefix>-xxxxxx, 6 hex characters"),
  );
}
