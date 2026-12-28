import type { SlotDeclaration } from "@auaust/nexus/extensions";

import { instructionSlot, type InstructionContribution } from "#instructions";
import { readOwnPackage } from "#workflows/config";

/**
 * The slots a tool can open to packages for metalbrain, by name, each a plain
 * declaration naming metalbrain as its owner. Generated rules have none:
 * metalbrain reads the `./agents/rules` export of the listed packages itself.
 */
export async function getContributionSlots(): Promise<{
  readonly "agents.instructions": SlotDeclaration<InstructionContribution>;
}> {
  return {
    "agents.instructions": {
      ...instructionSlot,
      package: await readOwnPackage(),
    },
  };
}
