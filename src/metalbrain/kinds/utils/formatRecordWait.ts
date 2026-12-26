import type { RecordWait } from "#metalbrain/records";

/**
 * A wait after the word "waits": what on, why, and what the reason rests on.
 */
export function formatRecordWait({ on, why, read }: RecordWait): string {
  return `on ${on}: ${why} (${read === undefined ? "text alone" : `read at ${read}`})`;
}
