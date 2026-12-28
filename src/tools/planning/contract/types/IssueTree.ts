import type { GithubIssue } from "#tools/planning/contract/types/GithubIssue.ts";

export interface IssueTree {
  readonly repository: string;
  readonly issue: GithubIssue;
  readonly subIssues: readonly IssueTree[];
}
