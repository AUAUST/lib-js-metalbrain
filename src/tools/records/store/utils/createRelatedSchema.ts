import { array, minLength, pipe } from "valibot";

import { createRecordIdSchema } from "#tools/records/store/ids";

/**
 * The schema of the `related` key of a kind declaring `related`.
 */
export function createRelatedSchema() {
  return pipe(array(createRecordIdSchema()), minLength(1, "expected IDs"));
}
