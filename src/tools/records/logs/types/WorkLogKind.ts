import type { GroupedRecordKind } from "#tools/records/store";
import type { workKind } from "#tools/records/store/constants";

/**
 * The record kind of a log of work, the backlog or one a project declares.
 */
export type WorkLogKind = Omit<GroupedRecordKind, keyof typeof workKind> &
  typeof workKind;
