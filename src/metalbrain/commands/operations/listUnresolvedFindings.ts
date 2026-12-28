import { loadUnresolvedInstructions } from "#metalbrain/commands/operations/loadUnresolvedInstructions.ts";
import type { ProjectSource } from "#metalbrain/commands/ports";
import type { ContributionFinding } from "#metalbrain/instructions";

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
