import { issueContracts } from "#tools/planning/contract/constants";
import { findTypeMeaning } from "#tools/planning/contract/utils/findTypeMeaning.ts";
import type {
  ContractMeaning,
  ContractNames,
  IssueType,
} from "#tools/planning/contract/types";

function hasContract(meaning: IssueType): meaning is ContractMeaning {
  return meaning in issueContracts;
}

export function findContractMeaning(
  contractNames: ContractNames,
  name: string | undefined,
): ContractMeaning | undefined {
  const meaning = findTypeMeaning(contractNames, name);

  return meaning !== undefined && hasContract(meaning) ? meaning : undefined;
}
