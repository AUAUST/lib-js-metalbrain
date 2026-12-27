import { map } from "@auaust/toolkit/array";

import { planningFeature } from "#metalbrain/commands/constants";
import {
  contributionSlots,
  instructionVersion,
} from "#metalbrain/instructions/constants";
import { generatePlanningSheetRules } from "#metalbrain/planning";
import {
  planningInstructions,
  planningSheetRule,
} from "#metalbrain/planning/constants";
import type { HostRuleGenerator } from "#metalbrain/config";
import type { MetalbrainPackage } from "#metalbrain/facts";
import type { Contributor } from "#metalbrain/instructions";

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
): Contributor<HostRuleGenerator> {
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
      "agents.rules": [
        {
          name: planningSheetRule,
          generate: generatePlanningSheetRules,
        },
      ],
    },
  };
}
