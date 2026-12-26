import {
  array,
  check,
  exactOptional,
  minLength,
  pipe,
  regex,
  strictObject,
  string,
  type GenericSchema,
} from "valibot";

import { countWords } from "#foundation/markdown";
import {
  statementWordCap,
  waitReasonWordCap,
} from "#metalbrain/records/constants";
import { parseRecordId } from "#metalbrain/records/utils/parseRecordId.ts";
import type { RecordKind, RecordWait } from "#metalbrain/records/types";

function createLineSchema(name: string, cap: number) {
  return pipe(
    string(),
    regex(/^[^\n]*\S[^\n]*$/u, "expected one line of text"),
    check((text) => {
      return countWords(text) <= cap;
    }, `expected a ${name} of at most ${cap} words`),
  );
}

/**
 * The schema of the `wait` key of a kind declaring `waits`.
 */
export function createWaitSchema({
  namespace,
  waits = {},
}: {
  readonly namespace: string;
  readonly waits?: RecordKind["waits"] | undefined;
}): GenericSchema<unknown, RecordWait> {
  const names = Object.keys(waits);

  const asking = names.filter((name) => {
    return waits[name]?.asks;
  });

  return pipe(
    strictObject({
      on: pipe(
        string(),
        check(
          (on) => {
            return (
              names.includes(on) || parseRecordId(on)?.namespace === namespace
            );
          },
          `expected ${names.join(", ")} or an entry ID as ${namespace}-xxxxxx`,
        ),
      ),
      why: exactOptional(createLineSchema("reason", waitReasonWordCap)),
      questions: exactOptional(
        pipe(
          array(createLineSchema("question", statementWordCap)),
          minLength(1, "expected questions"),
        ),
      ),
      read: exactOptional(
        pipe(string(), regex(/^[\da-f]{7,64}$/u, "expected a commit hash")),
      ),
    }),
    check(
      ({ on, why, questions }) => {
        return asking.includes(on)
          ? questions !== undefined && why === undefined
          : why !== undefined && questions === undefined;
      },
      `expected \`questions\` and no \`why\` on ${asking.join(", ")}, \`why\` and no \`questions\` on anything else`,
    ),
  );
}
