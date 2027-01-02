import {
  instructionVersion,
  type Contributor,
  type InstructionContribution,
} from "#instructions";
import type { Directory } from "#types";
import type { readTextPackage } from "#workflows/commands/operations/readTextPackage.ts";

/**
 * What a tool of metalbrain used in every project contributes as `feature`, its
 * texts in the `definitions` folder of the text package.
 */
export function createStandingContributor(
  { name, version, root }: Awaited<ReturnType<typeof readTextPackage>>,
  feature: string,
  {
    definitions,
    entries,
  }: {
    readonly definitions: Directory;
    readonly entries: readonly InstructionContribution[];
  },
): Contributor {
  return {
    name: feature,
    package: {
      name,
      version,
    },
    root,
    texts: new URL(`${definitions}/`, root),
    contributes: {
      "agents.instructions": {
        version: instructionVersion,
        entries,
      },
    },
  };
}
