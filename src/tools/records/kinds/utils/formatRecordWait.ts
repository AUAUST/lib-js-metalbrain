import { isRecordId, type RecordWait } from "#tools/records/store";

/**
 * A wait after the word "waits": what on, its reason or first question, and what
 * that rests on, left out for a wait on an entry resting on text alone.
 */
export function formatRecordWait({
  on,
  why,
  questions = [],
  read,
}: RecordWait): string {
  const [first = ""] = questions;

  const reason = why ?? first;

  const more = questions.length > 1 ? ` (+${questions.length - 1} more)` : "";

  const text = `on ${on}: ${reason}${more}`;

  if (read !== undefined) {
    return `${text} (read at ${read})`;
  }

  return isRecordId(on) ? text : `${text} (text alone)`;
}
