import { workKind } from "#tools/records/store/constants";
import type { WorkLogKind } from "#tools/records/logs/types";
import type { RecordKind } from "#tools/records/store";

/**
 * Whether `kind` is a log of work, the backlog or one a project declares.
 */
export function isWorkLog(kind: RecordKind | WorkLogKind): kind is WorkLogKind {
  return kind.fields === workKind.fields && "directory" in kind.location;
}
