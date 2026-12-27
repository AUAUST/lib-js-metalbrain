import { loadMetalbrainFacts } from "#metalbrain/commands/operations/loadMetalbrainFacts.ts";
import {
  leaveOutUnresolvedInstructions,
  listKnownDocuments,
  type ContributionFinding,
} from "#metalbrain/instructions";
import type { ProjectSource } from "#metalbrain/commands/ports";

/**
 * A finding for each contributed instruction the registry of `source`'s project
 * leaves out for naming what the project does not know.
 */
export async function listUnresolvedFindings(
  source: ProjectSource,
): Promise<readonly ContributionFinding[]> {
  const [facts, { instructions, documents = [] }] = await Promise.all([
    loadMetalbrainFacts(source),
    source.loadContributions(),
  ]);

  const { findings } = leaveOutUnresolvedInstructions(instructions, {
    declared: facts.fragments.declared,
    published: listKnownDocuments(documents, facts.fragments.metalbrain.root),
  });

  return findings;
}
