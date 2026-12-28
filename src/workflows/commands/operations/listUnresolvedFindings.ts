import { loadUnresolvedInstructions } from "#workflows/commands/operations/loadUnresolvedInstructions.ts";
import type { ContributionFinding } from "#instructions";
import type { ProjectSource } from "#workflows/commands/ports";

/**
 * A finding for each contributed instruction the registry of `source`'s project
 * leaves out for naming what the project does not know.
 */
export async function listUnresolvedFindings(
  source: ProjectSource,
): Promise<readonly ContributionFinding[]> {
  const { findings } = await loadUnresolvedInstructions(source);

  return findings;
}
