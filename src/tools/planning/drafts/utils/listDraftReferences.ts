import { isString } from "@auaust/toolkit";

import type { DraftManifest } from "#tools/planning/drafts/types";

export function listDraftReferences(
  entries: DraftManifest["subIssues"],
): readonly string[] {
  return (entries ?? []).map((entry) => {
    return isString(entry) ? entry : entry.ref;
  });
}
