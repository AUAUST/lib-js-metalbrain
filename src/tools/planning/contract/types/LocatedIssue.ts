import type { GithubIssue } from "#tools/planning/contract/types/GithubIssue.ts";

export interface LocatedIssue extends GithubIssue {
  readonly repository: string;
}
