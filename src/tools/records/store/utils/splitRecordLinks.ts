import { safeParse } from "valibot";

import { createWaitSchema } from "#tools/records/store/utils/createWaitSchema.ts";
import type { RecordKind, RecordWait } from "#tools/records/store/types";

/**
 * The wait of `entry` apart from its other keys, the entries it names as related
 * left out; an invalid wait stays among the keys.
 */
export function splitRecordLinks(
  kind: RecordKind,
  entry: Readonly<Record<string, unknown>>,
): {
  readonly wait?: RecordWait;
  readonly entry: Readonly<Record<string, unknown>>;
} {
  const { related, ...keys } = entry;

  const rest = kind.related === true ? keys : entry;

  if (kind.waits === undefined || rest.wait === undefined) {
    return { entry: rest };
  }

  const { wait, ...fields } = rest;

  const parsed = safeParse(createWaitSchema(kind), wait);

  return parsed.success
    ? { wait: parsed.output, entry: fields }
    : { entry: rest };
}
