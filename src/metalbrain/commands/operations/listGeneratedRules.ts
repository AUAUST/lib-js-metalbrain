import { rulesDirectory } from "#metalbrain/instructions/constants";
import type { ProjectSource } from "#metalbrain/commands/ports";
import type { File } from "#types";

/**
 * The installed rule files rule generators own, each with the package contributing
 * its generator, none for the project's own.
 */
export async function listGeneratedRules(
  source: ProjectSource,
): Promise<ReadonlyMap<File, string | undefined>> {
  const generators = await source.loadRuleGenerators();

  const generated = new Map<File, string | undefined>();

  for (const { generator, contributor } of generators) {
    const { name } = generator;

    for (const file of await source.filesystem.glob([
      `${rulesDirectory}/${name}.md`,
      `${rulesDirectory}/${name}/**/*.md`,
    ])) {
      generated.set(file, contributor);
    }
  }

  return generated;
}
