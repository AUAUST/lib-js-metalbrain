import { replaceOutsideCode } from "#foundation/markdown";
import { parseWorkReference, renderReference } from "#foundation/references";
import { textReferenceSource } from "#foundation/references/constants";
import { isForeignReference } from "#tools/planning/drafts/utils/isForeignReference.ts";
import { resolveIssueLocation } from "#tools/planning/drafts/utils/resolveIssueLocation.ts";
import type { IssueLocation } from "#tools/planning/contract";
import type { StemContext } from "#tools/planning/reads";

export function renderDraftReferences(
  text: string,
  target: string,
  context: StemContext,
  numbers: ReadonlyMap<string, IssueLocation>,
): string {
  return replaceOutsideCode(
    text,
    new RegExp(textReferenceSource, "g"),
    (match) => {
      const parsed = parseWorkReference(match);

      return parsed !== undefined && isForeignReference(parsed, context)
        ? match
        : renderReference(
            resolveIssueLocation(match, context, numbers),
            target,
          );
    },
  );
}
