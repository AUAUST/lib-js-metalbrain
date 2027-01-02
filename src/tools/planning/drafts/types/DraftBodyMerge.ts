import type { RenumberedEntry } from "#tools/planning/drafts/types/RenumberedEntry.ts";

/**
 * `conflicts` names each part both sides changed, `body` holding the merge
 * only without any.
 */
export interface DraftBodyMerge {
  readonly body: string;
  readonly conflicts: readonly string[];
  readonly renumbered: readonly RenumberedEntry[];
}
