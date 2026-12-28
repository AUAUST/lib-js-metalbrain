import type { ClosedSubIssue } from "#tools/planning/reads/types/ClosedSubIssue.ts";
import type { IssueTreeRead } from "#tools/planning/reads/types/IssueTreeRead.ts";

export type IssueTreeEntry = IssueTreeRead | ClosedSubIssue;
