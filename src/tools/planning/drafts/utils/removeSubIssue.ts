import { isSeq } from "yaml";

import { findSubIssue } from "#tools/planning/drafts/utils/findSubIssue.ts";
import type { Draft, DraftsContext } from "#tools/planning/drafts/types";

/**
 * Takes the issue at `stem` out of the sub-issues `manifest` lists, and gives
 * its entry there; `undefined` when it lists none.
 */
export function removeSubIssue(
  manifest: Draft["manifest"],
  stem: string,
  context: DraftsContext,
): unknown {
  const subIssues = manifest.get("subIssues", true);

  const items = isSeq(subIssues) ? subIssues.items : [];

  const index = findSubIssue(items, stem, context);

  const entry = items[index];

  if (index !== -1) {
    manifest.deleteIn(["subIssues", index]);
  }

  return entry;
}
