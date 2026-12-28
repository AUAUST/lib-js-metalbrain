import { toDraftReference } from "#foundation/references";
import { resolveIssueLocation } from "#tools/planning/drafts/utils/resolveIssueLocation.ts";
import type { IssueLocation } from "#tools/planning/contract";
import type {
  DraftsContext,
  PublishedDraft,
} from "#tools/planning/drafts/types";

export function findPublishedLocation(
  { stem }: PublishedDraft,
  context: DraftsContext,
  numbers: ReadonlyMap<string, IssueLocation>,
): IssueLocation {
  return resolveIssueLocation(toDraftReference(stem), context, numbers);
}
