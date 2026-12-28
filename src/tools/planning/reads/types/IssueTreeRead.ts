import type { IssueRead } from "#tools/planning/reads/types/IssueRead.ts";
import type { IssueTreeEntry } from "#tools/planning/reads/types/IssueTreeEntry.ts";

export interface IssueTreeRead {
  readonly kind: "read";
  readonly reference: string;
  readonly read: IssueRead;
  readonly subIssues: readonly IssueTreeEntry[];
}
