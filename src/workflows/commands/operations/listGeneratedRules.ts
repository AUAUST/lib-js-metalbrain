import { listRuleGlobs } from "#instructions";
import { listRuleOwners } from "#workflows/commands/operations/listRuleOwners.ts";
import type { File } from "#types";
import type { ProjectSource } from "#workflows/commands/ports";

/**
 * The installed rule files rule generators own, each with the package contributing
 * its generator, none for the project's own.
 */
export async function listGeneratedRules(
  source: ProjectSource,
): Promise<ReadonlyMap<File, string | undefined>> {
  const generated = new Map<File, string | undefined>();

  for (const { name, contributor } of await listRuleOwners(source)) {
    for (const file of await source.filesystem.glob(listRuleGlobs(name))) {
      generated.set(file, contributor);
    }
  }

  return generated;
}
