import type { LinkedIssue } from "#tools/github";
import type { GithubIssue } from "#tools/planning/contract/types/GithubIssue.ts";

export interface FetchedIssue extends GithubIssue {
  readonly id: number;
  readonly nodeId: string;
  readonly labels: readonly string[];
  readonly fields: Readonly<
    Record<string, string | number | readonly string[]>
  >;
  readonly stateReason: string | undefined;
  readonly subIssues: readonly LinkedIssue[];
  readonly blockedBy: readonly LinkedIssue[];
}
