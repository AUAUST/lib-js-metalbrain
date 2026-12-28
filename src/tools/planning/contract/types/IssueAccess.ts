import type { GithubAccess } from "#tools/github";
import type { ContractNames } from "#tools/planning/contract/types/ContractNames.ts";

export interface IssueAccess extends GithubAccess {
  readonly contractNames: ContractNames;
}
