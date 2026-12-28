import { flatMap } from "@auaust/toolkit/array";
import { keys } from "@auaust/toolkit/object";

import {
  claudeFeature,
  metalbrainFeature,
  planningFeature,
} from "#metalbrain/commands/constants";
import type { ProjectSource } from "#metalbrain/commands/ports";

/**
 * The names `@extension` blocks know active in `source`'s project: metalbrain's
 * own, planning's only while `github.planning` is on, and those of the packages
 * contributing to it.
 */
export async function listFeatures(
  source: ProjectSource,
): Promise<ReadonlySet<string>> {
  const [
    { planning },
    { packages },
  ] = await Promise.all([source.loadGithub(), source.loadContributions()]);

  return new Set([
    metalbrainFeature,
    claudeFeature,
    ...(planning ? [planningFeature] : []),
    ...flatMap(packages, ({ extensions = {} }) => keys(extensions)),
  ]);
}
