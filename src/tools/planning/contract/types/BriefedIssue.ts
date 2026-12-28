import type { IssueLocation } from "#tools/planning/contract/types/IssueLocation.ts";
import type { IssueShapeAudience } from "#tools/planning/contract/types/IssueShapeAudience.ts";

export interface BriefedIssue extends IssueLocation {
  readonly title: string;
  readonly audience: IssueShapeAudience;
}
