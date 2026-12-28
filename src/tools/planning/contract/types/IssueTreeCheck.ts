import type { IssueCheckout } from "#tools/planning/contract/types/IssueCheckout.ts";
import type { IssueLocation } from "#tools/planning/contract/types/IssueLocation.ts";
import type { ReadyIssue } from "#tools/planning/contract/types/ReadyIssue.ts";
import type { WalkedIssue } from "#tools/planning/contract/types/WalkedIssue.ts";

export interface IssueTreeCheck {
  readonly repository: string;
  readonly checkouts: readonly IssueCheckout[];
  readonly issues: readonly WalkedIssue[];
  readonly ready: readonly ReadyIssue[];
  readonly planningDue: readonly IssueLocation[];
  readonly finished: boolean;
}
