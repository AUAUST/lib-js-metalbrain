import { safeParse } from "valibot";

import { createWaitSchema } from "#metalbrain/records/utils/createWaitSchema.ts";
import type { RecordKind, RecordWait } from "#metalbrain/records/types";

/**
 * The wait of `entry` apart from its other keys; an entry of a kind without
 * waits, or whose wait departs from its shape, is left whole.
 */
export function splitRecordWait(
  { waits }: RecordKind,
  entry: Readonly<Record<string, unknown>>,
): {
  readonly wait?: RecordWait;
  readonly entry: Readonly<Record<string, unknown>>;
} {
  const { wait, ...rest } = entry;

  if (waits === undefined || wait === undefined) {
    return { entry };
  }

  const parsed = safeParse(createWaitSchema(waits), wait);

  return parsed.success ? { wait: parsed.output, entry: rest } : { entry };
}
