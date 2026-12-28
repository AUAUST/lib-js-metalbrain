import type { IssueLocation } from "#tools/planning/contract/types/IssueLocation.ts";
import type { LocalCommit } from "#tools/planning/contract/types/LocalCommit.ts";

export interface RelatedIssue extends IssueLocation {
  readonly state: "open" | "closed";
  readonly closedBy?: LocalCommit | undefined;
}
