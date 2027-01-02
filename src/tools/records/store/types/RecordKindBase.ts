import type { RecordKind } from "#tools/records/store/types/RecordKind.ts";

/**
 * What the nature of its entries fixes in a record kind, work or observations.
 */
export type RecordKindBase = Omit<
  RecordKind,
  "name" | "namespace" | "purpose" | "location" | "closing" | "groupsApart"
>;
