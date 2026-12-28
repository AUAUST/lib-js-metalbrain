import {
  formatUncitableCitations,
  type CitationPolicy,
  type DisclosurePolicy,
} from "#project/texts";
import { findDraftDisclosures } from "#tools/planning/drafts/operations/findDraftDisclosures.ts";
import { checkDrafts } from "#tools/planning/drafts/utils/checkDrafts.ts";
import type { IssueFinding } from "#tools/planning/contract";
import type { Draft, DraftsContext } from "#tools/planning/drafts/types";

/**
 * What `checkDrafts` finds in each of `drafts`, and each whose body cites what
 * `citations` finds uncitable or whose publishing `disclosure` refuses.
 */
// @debt a draft for another repository is judged by this project's ignore rules, which may refuse a path that repository tracks
export async function checkCitedDrafts(
  drafts: ReadonlyMap<string, Draft>,
  citations: CitationPolicy,
  disclosure: DisclosurePolicy,
  context: DraftsContext,
  options: Parameters<typeof checkDrafts>[2],
): Promise<ReadonlyMap<string, readonly IssueFinding[]>> {
  const checked = new Map(checkDrafts(drafts, context, options));

  for (const [stem, draft] of drafts) {
    const uncitable = await citations.findUncitableCitations(draft.body);

    if (uncitable.length > 0) {
      checked.set(stem, [
        ...(checked.get(stem) ?? []),
        {
          rule: "citations",
          message: formatUncitableCitations(
            "the body",
            uncitable,
            citations.lastingOption,
          ),
        },
      ]);
    }

    const refusals = await findDraftDisclosures(
      stem,
      draft,
      context,
      disclosure,
    );

    checked.set(stem, [
      ...(checked.get(stem) ?? []),
      ...refusals.map((message) => {
        return { rule: "disclosure", message };
      }),
    ]);
  }

  return checked;
}
