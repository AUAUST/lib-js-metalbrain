import type { IssueSearchState } from "#tools/planning/reads/types/IssueSearchState.ts";
import type { IssueSummary } from "#tools/planning/reads/types/IssueSummary.ts";

export interface IssueSearch {
  readonly repository: string;
  readonly query: string | undefined;
  readonly state: IssueSearchState;
  readonly issues: readonly IssueSummary[];
}
