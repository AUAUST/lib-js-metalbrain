import { array, check, minLength, pipe, string } from "valibot";

import { parseRecordId } from "#metalbrain/records/utils/parseRecordId.ts";
import type { RecordKind } from "#metalbrain/records/types";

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
