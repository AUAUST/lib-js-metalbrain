import {
  instructionVersion,
  type Contributor,
  type InstructionContribution,
} from "#instructions";
import type { readTextPackage } from "#workflows/commands/operations/readTextPackage.ts";

/**
 * What a tool of metalbrain used in every project contributes as `feature`,
 * from the text package.
 */
export function createStandingContributor(
  { name, version, root }: Awaited<ReturnType<typeof readTextPackage>>,
  feature: string,
  entries: readonly InstructionContribution[],
): Contributor {
  return {
    name: feature,
    package: {
      name,
      version,
    },
    root,
    contributes: {
      "agents.instructions": {
        version: instructionVersion,
        entries,
      },
    },
  };
}
