import { issueContracts } from "#tools/planning/contract/constants";
import type {
  ContractMeaning,
  IssueContract,
} from "#tools/planning/contract/types";

export function findIssueContract(
  meaning: ContractMeaning | undefined,
): IssueContract | undefined {
  return meaning === undefined ? undefined : issueContracts[meaning];
}
