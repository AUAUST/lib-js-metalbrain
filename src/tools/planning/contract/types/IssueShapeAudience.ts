import type { IssueAudience } from "#tools/planning/contract/types/IssueAudience.ts";

export type IssueShapeAudience =
  | IssueAudience
  | "orchestrator"
  | "verification";
