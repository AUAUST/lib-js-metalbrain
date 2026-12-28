import { isSameIssue } from "#tools/planning/contract/utils/isSameIssue.ts";
import type { IssueLocation } from "#tools/planning/contract/types";

export function includesIssue(
  list: readonly IssueLocation[],
  location: IssueLocation,
): boolean {
  return list.some((entry) => isSameIssue(entry, location));
}
