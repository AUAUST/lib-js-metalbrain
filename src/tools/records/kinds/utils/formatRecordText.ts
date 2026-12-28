import {
  formatBacklogEntryLine,
  formatBacklogEntryTitle,
} from "#tools/records/backlog";
import { backlog } from "#tools/records/backlog/constants";
import { formatRecordWait } from "#tools/records/kinds/utils/formatRecordWait.ts";
import { formatLogEntryLine } from "#tools/records/logs";
import type { ListedRecord, RecordKind } from "#tools/records/store";

// @debt the `category` flag branches backlog's line format only; a kind declaring its own line parts would let trees and lists compose them
/**
 * The text of a listed entry of `kind` after its ID, as its kind's `list`
 * prints it, followed by the entries related to it, its wait, then its tap
 * count, once it has them.
 */
export function formatRecordText(
  kind: RecordKind,
  record: ListedRecord,
  {
    category = true,
  }: {
    /**
     * `false` leaves out the backlog entry's category, for output showing
     * it above the line.
     */
    category?: boolean;
  } = {},
): string {
  const formatBacklog = category
    ? formatBacklogEntryLine
    : formatBacklogEntryTitle;

  const line = kind.name === backlog.name
    ? formatBacklog(record)
    : formatLogEntryLine(kind, record);

  const { related, wait, taps } = record;

  const linked = related.length === 0
    ? line
    : `${line} [related ${related.map(({ id }) => id).join(", ")}]`;

  const stated = wait === undefined
    ? linked
    : `${linked} [waits ${formatRecordWait(wait)}]`;

  const { length } = taps;

  return length === 0
    ? stated
    : `${stated} (${length} tap${length === 1 ? "" : "s"})`;
}
