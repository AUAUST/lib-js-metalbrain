import { mapValues } from "@auaust/toolkit/object";
import type { SlotDeclaration } from "@auaust/nexus/extensions";

import { readOwnPackage } from "#metalbrain/config";
import { contributionSlots } from "#metalbrain/instructions/constants";

/**
 * The slots packages contribute to metalbrain through, by name, each a plain
 * declaration naming metalbrain as its owner. `agents.rules` opens to no package:
 * metalbrain reads the `./agents/rules` export of the listed packages itself.
 */
export async function getContributionSlots(): Promise<
  Readonly<Record<string, SlotDeclaration>>
> {
  const owner = await readOwnPackage();

  return mapValues(contributionSlots, (slot): SlotDeclaration => {
    return { ...slot, package: owner };
  });
}
