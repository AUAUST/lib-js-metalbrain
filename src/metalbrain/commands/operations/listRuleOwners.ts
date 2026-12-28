import type { ProjectSource } from "#metalbrain/commands/ports";

/**
 * The rule generators of `source`'s project by name, those left out unread
 * included, each with the package contributing it, none for the project's own.
 */
export async function listRuleOwners(source: ProjectSource): Promise<
  readonly {
    readonly name: string;
    readonly contributor: string | undefined;
  }[]
> {
  const [generators, { unread = [] }] = await Promise.all([
    source.loadRuleGenerators(),
    source.loadContributions(),
  ]);

  return [
    ...unread.flatMap(({ package: contributor, generators: names = [] }) => {
      return names.map((name) => {
        return { name, contributor };
      });
    }),
    ...generators.map(({ generator, contributor }) => {
      return { name: generator.name, contributor };
    }),
  ];
}
