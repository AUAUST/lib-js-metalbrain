import type { GithubAccess } from "#metalbrain/github";
import type { ContractNames } from "#metalbrain/planning/issues/contract/types/ContractNames.ts";

export interface IssueAccess extends GithubAccess {
  readonly contractNames: ContractNames;
}
