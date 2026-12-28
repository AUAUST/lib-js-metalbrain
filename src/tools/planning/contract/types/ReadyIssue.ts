import type { BriefedIssue } from "#tools/planning/contract/types/BriefedIssue.ts";

export interface ReadyIssue extends BriefedIssue {
  readonly remainder: boolean;
  readonly followers: readonly BriefedIssue[];
}
