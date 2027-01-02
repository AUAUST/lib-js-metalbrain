import type { Document } from "yaml";

import { isString } from "@auaust/toolkit";

import {
  findContractMeaning,
  findIssueContract,
  type ContractNames,
  type IssueContract,
} from "#tools/planning/contract";

/**
 * The contract of the type `manifest` sets.
 */
export function findDraftContract(
  manifest: Document,
  contractNames: ContractNames,
): IssueContract | undefined {
  const type = manifest.get("type");

  return findIssueContract(
    findContractMeaning(contractNames, isString(type) ? type : undefined),
  );
}
