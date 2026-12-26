import {
  check,
  exactOptional,
  picklist,
  pipe,
  regex,
  strictObject,
  string,
  type GenericSchema,
} from "valibot";

import { countWords } from "#foundation/markdown";
import { waitReasonWordCap } from "#metalbrain/records/constants";
import type { RecordWait } from "#metalbrain/records/types";

/**
 * The schema of the `wait` key of a kind declaring `waits`.
 */
export function createWaitSchema(
  waits: Readonly<Record<string, string>>,
): GenericSchema<unknown, RecordWait> {
  return strictObject({
    on: picklist(Object.keys(waits)),
    why: pipe(
      string(),
      regex(/^[^\n]*\S[^\n]*$/u, "expected one line of text"),
      check((why) => {
        return countWords(why) <= waitReasonWordCap;
      }, `expected a reason of at most ${waitReasonWordCap} words`),
    ),
    read: exactOptional(
      pipe(string(), regex(/^[\da-f]{7,64}$/u, "expected a commit hash")),
    ),
  });
}
