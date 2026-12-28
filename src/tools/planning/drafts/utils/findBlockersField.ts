import type { ContractNames } from "#tools/planning/contract";
import type {
  ManifestField,
  ManifestTarget,
} from "#tools/planning/drafts/types";

export function findBlockersField(
  target: ManifestTarget,
  contractNames: ContractNames,
): ManifestField {
  const field = target.types
    .flatMap(({ fields }) => fields)
    .find(({ name }) => name === contractNames.fields.blockers);

  if (field === undefined) {
    throw new Error(
      `No issue type of ${target.repository} pins the field ${contractNames.fields.blockers}: map \`github.contract.fields.blockers\` or run \`metalbrain github fetch\``,
    );
  }

  return field;
}
