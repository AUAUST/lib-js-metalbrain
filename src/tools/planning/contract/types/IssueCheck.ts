import type { IssueFinding } from "#tools/planning/contract/types/IssueFinding.ts";
import type { LocalCommit } from "#tools/planning/contract/types/LocalCommit.ts";
import type { RelatedIssue } from "#tools/planning/contract/types/RelatedIssue.ts";

export interface IssueCheck {
  readonly repository: string;
  readonly findings: readonly IssueFinding[];
  readonly subIssues: readonly RelatedIssue[];
  readonly blockedBy: readonly RelatedIssue[];
  readonly towards: readonly LocalCommit[];
}
