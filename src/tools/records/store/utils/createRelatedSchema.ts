import { array, check, minLength, pipe, string } from "valibot";

import { parseRecordId } from "#tools/records/store/ids";
import type { RecordKind } from "#tools/records/store/types";

/**
 * The schema of the `related` key of a kind declaring `related`.
 */
export function createRelatedSchema({
  namespace,
}: Pick<RecordKind, "namespace">) {
  return pipe(
    array(
      pipe(
        string(),
        check(
          (id) => parseRecordId(id)?.namespace === namespace,
          `expected an ID as ${namespace}-xxxxxx, 6 hex characters`,
        ),
      ),
    ),
    minLength(1, "expected IDs"),
  );
}
