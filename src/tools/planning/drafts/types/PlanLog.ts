import type { IssueLocation, PlanningLog } from "#tools/planning/contract";

export interface PlanLog extends PlanningLog {
  readonly plan: IssueLocation;
}
