import type { SlotDeclaration } from "@auaust/nexus/extensions";

import {
  instructionSlot,
  logSlot,
  siteSlot,
  type InstructionContribution,
  type LogDeclaration,
  type SiteContribution,
} from "#instructions";
import { readOwnPackage } from "#workflows/config";

/**
 * The slots a tool can open to packages for metalbrain, by name, each a plain
 * declaration naming metalbrain as its owner. Generated rules have none:
 * metalbrain reads the `./agents/rules` export of the listed packages itself.
 */
export async function getContributionSlots(): Promise<{
  readonly "agents.instructions": SlotDeclaration<InstructionContribution>;
  readonly "agents.sites": SlotDeclaration<SiteContribution>;
  readonly "agents.logs": SlotDeclaration<LogDeclaration>;
}> {
  const owner = await readOwnPackage();

  return {
    "agents.instructions": {
      ...instructionSlot,
      package: owner,
    },
    "agents.sites": {
      ...siteSlot,
      package: owner,
    },
    "agents.logs": {
      ...logSlot,
      package: owner,
    },
  };
}
