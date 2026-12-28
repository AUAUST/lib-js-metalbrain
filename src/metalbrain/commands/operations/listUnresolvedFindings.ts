import { loadMetalbrainProfile } from "#metalbrain/commands/operations/loadMetalbrainProfile.ts";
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
  const [profile, { instructions, documents = [] }] = await Promise.all([
    loadMetalbrainProfile(source),
    source.loadContributions(),
  ]);

  const { findings } = leaveOutUnresolvedInstructions(instructions, {
    declared: profile.fragments.declared,
    published: listKnownDocuments(documents, profile.fragments.metalbrain.root),
  });

  return findings;
}
