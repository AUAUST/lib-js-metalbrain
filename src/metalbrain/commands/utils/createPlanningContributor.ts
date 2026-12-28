import { map } from "@auaust/toolkit/array";

import { planningFeature } from "#metalbrain/commands/constants";
import {
  contributionSlots,
  instructionVersion,
  ruleVersion,
} from "#metalbrain/instructions/constants";
import { generatePlanningSheetRules } from "#metalbrain/planning";
import {
  planningInstructions,
  planningSheetRule,
} from "#metalbrain/planning/constants";
import type { Contributor } from "#metalbrain/instructions";
import type { MetalbrainPackage } from "#metalbrain/profile";

/**
 * What planning contributes from `textPackage`, applied while `isActive`.
 */
export function createPlanningContributor(
  {
    name,
    version,
    root,
  }: Pick<MetalbrainPackage, "root"> & {
    readonly name: string;
    readonly version: string;
  },
  isActive: boolean,
): Contributor {
  return {
    name: planningFeature,
    package: {
      name,
      version,
    },
    root,
    when: isActive,
    owns: {
      slots: contributionSlots,
    },
    contributes: {
      "agents.instructions": {
        version: instructionVersion,
        entries: map(planningInstructions, (entry) => {
          return {
            kind: entry.kind,
            name: entry.name,
            former: entry,
          };
        }),
      },
      "agents.rules": {
        version: ruleVersion,
        entries: [
          {
            name: planningSheetRule,
            load: generatePlanningSheetRules,
          },
        ],
      },
    },
  };
}
