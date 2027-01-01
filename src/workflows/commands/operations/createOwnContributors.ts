import { gitDocuments, gitInstructions } from "#tools/git";
import { recordInstructions } from "#tools/records/agents/constants";
import { gitFeature, recordsFeature } from "#workflows/commands/constants";
import { createGithubContributor } from "#workflows/commands/utils/createGithubContributor.ts";
import { createPlanningContributor } from "#workflows/commands/utils/createPlanningContributor.ts";
import { createStandingContributor } from "#workflows/commands/utils/createStandingContributor.ts";
import { listInstructionEntries } from "#workflows/commands/utils/listInstructionEntries.ts";
import type { Contributor } from "#instructions";
import type { readTextPackage } from "#workflows/commands/operations/readTextPackage.ts";

/**
 * The contributors metalbrain registers itself, from its own `textPackage`,
 * planning active while `planning` is on.
 */
export function createOwnContributors(
  textPackage: Awaited<ReturnType<typeof readTextPackage>>,
  { planning }: { readonly planning: boolean },
): readonly Contributor[] {
  return [
    createStandingContributor(
      textPackage,
      recordsFeature,
      listInstructionEntries(recordInstructions),
    ),
    createStandingContributor(
      textPackage,
      gitFeature,
      listInstructionEntries(gitInstructions, gitDocuments),
    ),
    createPlanningContributor(textPackage, planning),
    createGithubContributor(textPackage),
  ];
}
