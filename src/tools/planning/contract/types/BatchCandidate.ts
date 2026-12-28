import type { IssueLocation } from "#tools/planning/contract/types/IssueLocation.ts";
import type { IssueShapeAudience } from "#tools/planning/contract/types/IssueShapeAudience.ts";
import type { IssueTree } from "#tools/planning/contract/types/IssueTree.ts";

export interface BatchCandidate {
  readonly location: IssueLocation;
  readonly title: string;
  readonly closed: boolean;
  readonly audience: IssueShapeAudience | undefined;
  readonly readyOnceUnblocked: boolean;
  readonly remainder: boolean;
  readonly openBlockers: readonly IssueLocation[];
  readonly later: readonly IssueTree[];
}
