import { cache } from "@auaust/toolkit/function";

import { createProjectGitReader } from "#metalbrain/commands/adapters/createProjectGitReader.ts";
import { planningFeature } from "#metalbrain/commands/constants";
import { listFeatures } from "#metalbrain/commands/operations/listFeatures.ts";
import { resolveOwners } from "#metalbrain/planning";
import {
  createMetalbrainProfile,
  type MetalbrainProfile,
} from "#metalbrain/profile";
import type { ProjectSource } from "#metalbrain/commands/ports";

async function buildProfile(source: ProjectSource): Promise<MetalbrainProfile> {
  const [
    { compass, wordCaps, outputLimit },
    codeFiles,
    { packages, facts = new Map() },
    features,
    { owners: configured, planning },
  ] = await Promise.all([
    source.loadAgents(),
    source.loadCodeFiles(),
    source.loadContributions(),
    listFeatures(source),
    source.loadGithub(),
  ]);

  return createMetalbrainProfile({
    compass,
    compassOption: source.describeOption("compass"),
    syncCommand: source.syncCommand,
    wordCaps,
    outputLimit,
    codeFiles,
    facts,
    owners: await resolveOwners({
      git: createProjectGitReader(source),
      root: source.root,
      configured,
    }),
    metalbrain: {
      ...source.textPackage,
      extensions: {
        ...source.textPackage.extensions,
        [planningFeature]: planning,
      },
    },
    features,
    packages,
  });
}

/**
 * The profile metalbrain renders the instructions of `source`'s project from,
 * built once per source.
 */
export const loadMetalbrainProfile = cache(buildProfile);
