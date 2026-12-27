import { partition } from "@auaust/toolkit/array";

import { instructionDirectories } from "#metalbrain/instructions/constants";
import type { InstructionEntry } from "#metalbrain/instructions/ports";

/**
 * Creates what brings the path of a text, without `.md`, from a former name to
 * the current one, active `instructions` first, a name still in use kept.
 *
 * @throws {Error} Two active ones of a kind state the same former name.
 */
export function createPathResolver(
  instructions: readonly {
    readonly entry: Pick<InstructionEntry, "kind" | "name" | "formerNames">;
    readonly active: boolean;
  }[],
): (path: string) => string {
  const currentPaths = new Map<string, string>();

  for (const group of partition(instructions, ({ active }) => active)) {
    for (const { entry } of group) {
      const path = `${instructionDirectories[entry.kind]}/${entry.name}`;

      if (!currentPaths.has(path)) {
        currentPaths.set(path, path);
      }
    }

    for (const { entry, active } of group) {
      const { kind, name, formerNames = [] } = entry;

      const directory = instructionDirectories[kind];
      const current = `${directory}/${name}`;

      for (const former of formerNames) {
        const path = `${directory}/${former}`;
        const claimed = currentPaths.get(path);

        if (claimed === undefined) {
          currentPaths.set(path, current);
        } else if (active && claimed !== path && claimed !== current) {
          throw new Error(
            `Agent ${kind} "${former}" is a former name of both ${claimed} and ${current}`,
          );
        }
      }
    }
  }

  return (path) => {
    const [directory, name, ...rest] = path.split("/");

    const current = currentPaths.get(`${directory}/${name}`);

    return current === undefined ? path : [current, ...rest].join("/");
  };
}
