import type { IssueLocation } from "#tools/planning/contract";

export interface CommentWrite {
  readonly location: IssueLocation;
  readonly id: number;
  readonly edited: boolean;
}
