import { renderReference } from "#foundation/references";
import { findPublishedLocation } from "#tools/planning/drafts/utils/findPublishedLocation.ts";
import { renderDraftReferences } from "#tools/planning/drafts/utils/renderDraftReferences.ts";
import type { IssueLocation } from "#tools/planning/contract";
import type { DraftsContext, Resplit } from "#tools/planning/drafts/types";

/**
 * The issue and the reason of a re-split as a log in `repository` writes them.
 */
export function renderResplit(
  { draft, reason }: Pick<Resplit, "draft" | "reason">,
  repository: string,
  context: DraftsContext,
  numbers: ReadonlyMap<string, IssueLocation>,
): { readonly reference: string; readonly text: string } {
  return {
    reference: renderReference(
      findPublishedLocation(draft, context, numbers),
      repository,
    ),
    text: renderDraftReferences(
      reason.trim().replaceAll(/\s+/g, " "),
      repository,
      context,
      numbers,
    ),
  };
}
