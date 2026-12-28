import { createFragmentSources } from "#metalbrain/profile/operations/createFragmentSources.ts";
import type {
  ContributingPackage,
  MetalbrainPackage,
  MetalbrainProfile,
} from "#metalbrain/profile/types";

/**
 * Builds the profile instructions render from, out of the config values it states
 * and the active extensions.
 */
export function createMetalbrainProfile({
  compass,
  compassOption,
  syncCommand,
  wordCaps,
  outputLimit,
  codeFiles,
  owners,
  facts,
  metalbrain,
  features,
  packages,
}: Omit<MetalbrainProfile, "fragments"> & {
  /**
   * Package shipping metalbrain's own instructions.
   */
  metalbrain: MetalbrainPackage;
  /**
   * Active extensions, whose fragments the profile sources.
   */
  features: Iterable<string>;
  /**
   * The package roots fragments are also sought in.
   */
  packages: readonly ContributingPackage[];
}): MetalbrainProfile {
  return {
    compass,
    compassOption,
    syncCommand,
    wordCaps,
    outputLimit,
    codeFiles,
    owners,
    facts,
    fragments: createFragmentSources(metalbrain, { features, packages }),
  };
}
