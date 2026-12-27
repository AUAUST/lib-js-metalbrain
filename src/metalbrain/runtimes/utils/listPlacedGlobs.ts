import { rulesDirectory } from "#metalbrain/instructions/constants";
import type { AgentRuntime } from "#metalbrain/runtimes/ports";
import type { Globs } from "#types";

/**
 * Globs of the files sync places or empties whatever the instruction files
 * the project lists.
 */
export function listPlacedGlobs(runtimes: readonly AgentRuntime[]): Globs {
  return [
    `${rulesDirectory}/**/*.md`,
    ...runtimes.flatMap(({ skills, agents }) => {
      return [
        ...(skills === undefined ? [] : [`${skills}/*/*.md`]),
        ...(agents === undefined ? [] : [`${agents}/*.md`]),
      ];
    }),
  ];
}
