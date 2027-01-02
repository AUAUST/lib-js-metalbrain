import {
  contributionSlots,
  instructionVersion,
  ruleVersion,
  type Contributor,
} from "#instructions";
import {
  planningDefinitionsFolder,
  planningSheetRule,
} from "#tools/planning/agents/constants";
import { listPlanningInstructions } from "#tools/planning/agents/utils/listPlanningInstructions.ts";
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
    texts: new URL(`${planningDefinitionsFolder}/`, root),
    when: isActive,
    owns: {
      slots: contributionSlots,
    },
    contributes: {
      "agents.instructions": {
        version: instructionVersion,
        entries: listPlanningInstructions(),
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
