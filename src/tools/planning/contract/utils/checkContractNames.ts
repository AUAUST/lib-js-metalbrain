import { entries, keys } from "@auaust/toolkit/object";

import { optionMeanings } from "#tools/planning/options/constants";
import type { GithubSnapshot } from "#tools/github";
import type { ContractNames } from "#tools/planning/contract/types";

function listUnknownNames(
  kind: "field" | "type",
  names: Readonly<Record<string, string>>,
  known: readonly { readonly name: string }[],
  where: string,
): string[] {
  return entries(names)
    .filter(([, name]) => {
      return !known.some((candidate) => candidate.name === name);
    })
    .map(([meaning, name]) => {
      return `${kind} meaning \`${meaning}\` maps to "${name}", which is no ${kind} of ${where}`;
    });
}

export function checkContractNames(
  contractNames: ContractNames,
  snapshot: GithubSnapshot,
): string[] {
  const problems: string[] = [];

  for (const [organization, { types, fields }] of entries(
    snapshot.organizations,
  )) {
    const where = `the ${organization} organization of the snapshot`;

    problems.push(
      ...listUnknownNames("type", contractNames.types, types, where),
      ...listUnknownNames("field", contractNames.fields, fields, where),
    );

    for (const meaning of keys(optionMeanings)) {
      const name = contractNames.options[meaning];

      const fieldName = contractNames.fields[optionMeanings[meaning].field];

      const field = fields.find((candidate) => candidate.name === fieldName);

      if (
        field !== undefined &&
        !field.options.some((option) => option.name === name)
      ) {
        problems.push(
          `option meaning \`${meaning}\` maps to "${name}", which is no option of the "${fieldName}" field of ${where}`,
        );
      }
    }
  }

  return problems;
}
