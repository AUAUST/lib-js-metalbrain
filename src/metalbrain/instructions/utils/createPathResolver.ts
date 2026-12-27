import { instructionDirectories } from "#metalbrain/instructions/constants";
import type { InstructionEntry } from "#metalbrain/instructions/ports";

/**
 * Creates what brings a path among a package's texts, without `.md`, from a
 * former name of `entries` to the current one, a name still in use kept.
 *
 * @throws {Error} Two entries of a kind state the same former name.
 */
export function createPathResolver(
  entries: readonly Pick<InstructionEntry, "kind" | "name" | "formerNames">[],
): (path: string) => string {
  const names = new Set(
    entries.map(({ kind, name }) => `${instructionDirectories[kind]}/${name}`),
  );

  const renamed = new Map<string, string>();

  for (const { kind, name, formerNames = [] } of entries) {
    const directory = instructionDirectories[kind];
    const current = `${directory}/${name}`;

    for (const former of formerNames) {
      const path = `${directory}/${former}`;
      const claimed = renamed.get(path);

      if (claimed !== undefined && claimed !== current) {
        throw new Error(
          `Agent ${kind} "${former}" is a former name of both ${claimed} and ${current}`,
        );
      }

      if (!names.has(path)) {
        renamed.set(path, current);
      }
    }
  }

  return (path) => {
    const [directory, name, ...rest] = path.split("/");

    const current = renamed.get(`${directory}/${name}`);

    return current === undefined ? path : [current, ...rest].join("/");
  };
}
