import type { IssueLocation } from "#tools/planning/contract";

export interface CachedRelation extends IssueLocation {
  readonly state: "open" | "closed";
  readonly title: string;
}
