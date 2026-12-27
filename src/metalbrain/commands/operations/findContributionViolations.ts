import { findInstalledManifest, type ExportLocator } from "#foundation/data";
import { readTextPackage } from "#metalbrain/commands/operations/readTextPackage.ts";
import { createPlanningContributor } from "#metalbrain/commands/utils/createPlanningContributor.ts";
import {
  collectContributors,
  findContributorViolations,
} from "#metalbrain/instructions";
import type { Directory, PackageName } from "#types";

/**
 * Finds, in the tests of the package `name` at `root`, what is wrong with the
 * instructions and documents it contributes in code: where they and their texts
 * disagree, and which names neither metalbrain nor the `packages` they refer to
 * register, as installed there, active in a project or not.
 *
 * @throws {Error} The package does not export its contributions, or one of the
 * `packages` contributes nothing.
 */
export async function findContributionViolations({
  name,
  root,
  packages = [],
  locateExport,
}: {
  readonly name: PackageName;
  readonly root: Directory;
  readonly packages?: readonly PackageName[];
  /**
   * Answers the module to load in place of one a package exports, such as the
   * source of one not built yet.
   */
  readonly locateExport?: ExportLocator;
}): Promise<readonly string[]> {
  const textPackage = await readTextPackage();

  const installed = packages.filter((listed) => {
    return findInstalledManifest(root, listed) !== undefined;
  });

  const registry = await collectContributors(
    [createPlanningContributor(textPackage, true)],
    {
      root,
      source: `the check of ${name}`,
      listed: [...new Set([name, ...installed])],
      locateExport,
    },
  );

  return findContributorViolations(registry, {
    name,
    ownRoot: textPackage.root,
  });
}
