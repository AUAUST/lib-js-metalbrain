import { map } from "@auaust/toolkit/array";

import {
  contributionSlots,
  instructionVersion,
  ruleVersion,
  type Contributor,
} from "#instructions";
import {
  planningInstructions,
  planningSheetRule,
} from "#tools/planning/agents/constants";
import { issueDraftsDirectory } from "#tools/planning/reads/constants";
import { planningFeature } from "#workflows/commands/constants";
import type { MetalbrainPackage } from "#project/profile";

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
            load() {
              return Promise.resolve([
                {
                  name: planningSheetRule,
                  paths: [`${issueDraftsDirectory}**`],
                  directives: [planningSheetRule],
                },
              ]);
            },
          },
        ],
      },
    },
  };
}
