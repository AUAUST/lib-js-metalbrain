import { map } from "@auaust/toolkit/array";

import { createOwnContributors, readTextPackage } from "#workflows/commands";
import type { OwnContributor } from "#workflows/hosting/types";

/**
 * The contributors metalbrain registers itself in every project, whether or not
 * the project uses what they serve. A choice a host hands on under one's name
 * declines it, or one of its entries.
 */
export async function listContributors(): Promise<readonly OwnContributor[]> {
  const textPackage = await readTextPackage();

  const { name, version } = textPackage;

  return map(
    createOwnContributors(textPackage, { planning: true }),
    ({ name: contributor, contributes = {} }) => {
      return {
        name: contributor,
        package: { name, version },
        contributes,
      };
    },
  );
}
