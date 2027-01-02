import { isMap, isScalar } from "yaml";

import { findReferenceStem } from "#tools/planning/drafts/utils/findReferenceStem.ts";
import type { StemContext } from "#tools/planning/reads";

function readEntryReference(item: unknown) {
  if (isScalar(item)) {
    return item.value;
  }

  return isMap(item) ? item.get("ref") : undefined;
}

/**
 * The index in `items`, the `subIssues` of a manifest, of the issue at `stem`;
 * `-1` when they lack it.
 */
export function findSubIssue(
  items: readonly unknown[],
  stem: string,
  context: StemContext,
): number {
  return items.findIndex((item) => {
    return (
      findReferenceStem(String(readEntryReference(item)), context) === stem
    );
  });
}
