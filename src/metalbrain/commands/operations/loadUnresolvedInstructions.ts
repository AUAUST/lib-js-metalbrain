import { cache } from "@auaust/toolkit/function";

import { loadMetalbrainProfile } from "#metalbrain/commands/operations/loadMetalbrainProfile.ts";
import {
  leaveOutUnresolvedInstructions,
  listKnownDocuments,
  type ContributionFinding,
  type UnreadContribution,
} from "#metalbrain/instructions";
import type { ProjectSource } from "#metalbrain/commands/ports";

async function resolveInstructions(source: ProjectSource): Promise<{
  readonly findings: readonly ContributionFinding[];
  readonly unread: readonly UnreadContribution[];
}> {
  const [
    profile,
    { instructions, documents = [], unread = [] },
  ] = await Promise.all([
    loadMetalbrainProfile(source),
    source.loadContributions(),
  ]);

  const unresolved = leaveOutUnresolvedInstructions(instructions, {
    declared: profile.fragments.declared,
    facts: profile.facts,
    published: listKnownDocuments(documents, profile.fragments.metalbrain.root),
    unread,
  });

  return {
    findings: unresolved.findings,
    unread: [...unread, ...unresolved.unread],
  };
}

/**
 * What `source`'s project leaves out unread of its contributions, with a finding
 * for each instruction naming what the project does not know.
 */
export const loadUnresolvedInstructions = cache(resolveInstructions);
