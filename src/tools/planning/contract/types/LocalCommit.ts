import type { IssueCommit } from "#tools/planning/host";

/**
 * A commit of the checkout of `repository`.
 */
export interface LocalCommit extends IssueCommit {
  readonly repository: string;
}
