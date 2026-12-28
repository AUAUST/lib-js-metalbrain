import { toIssueKey } from "#tools/planning/contract/utils/toIssueKey.ts";
import type { IssueLocation } from "#tools/planning/contract/types";

export function isSameIssue(
  left: IssueLocation,
  right: IssueLocation,
): boolean {
  return toIssueKey(left) === toIssueKey(right);
}
