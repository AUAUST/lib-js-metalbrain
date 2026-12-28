import { homedir } from "node:os";

import { filter } from "@auaust/toolkit/array";

import {
  createIgnoreMatcher,
  listUnsharedPaths,
  normalizeInnerPath,
} from "#metalbrain/git";
import { listCitations, type CitationPolicy } from "#metalbrain/records";
import type { ProjectSource } from "#metalbrain/commands/ports";
import type { Directory } from "#types";

function isUnder(directory: Directory, path: string): boolean {
  return (
    directory !== "/" &&
    (path === directory || path.startsWith(`${directory}/`))
  );
}

/**
 * The citation policy of `source`'s project: uncitable are the paths another
 * checkout may lack and the `agents.citations.transient` ones, but none of
 * `agents.citations.lasting`.
 */
export function createCitationPolicy(source: ProjectSource): CitationPolicy {
  async function findUncitablePaths(paths: readonly string[]) {
    if (paths.length === 0) {
      return [];
    }

    const { citations, localFiles } = await source.loadAgents();

    const unshared = new Set(
      await listUnsharedPaths(source.root, paths, localFiles),
    );

    const isTransient = createIgnoreMatcher(citations.transient);

    const lasts = createIgnoreMatcher(citations.lasting);

    return filter(paths, (path) => {
      return (unshared.has(path) || isTransient(path)) && !lasts(path);
    });
  }

  async function findUncitableCitations(text: string) {
    const citations = listCitations(text);

    const inner = new Set(
      filter([...citations.values()], (path) => {
        return normalizeInnerPath(path) !== undefined;
      }),
    );

    const uncitable = new Set(await findUncitablePaths([...inner]));

    return [...citations]
      .filter(([, path]) => {
        return (
          uncitable.has(path) ||
          isUnder(source.root, path) ||
          isUnder(homedir(), path)
        );
      })
      .map(([citation]) => citation);
  }

  async function isLasting(path: string) {
    const { citations } = await source.loadAgents();

    return createIgnoreMatcher(citations.lasting)(path);
  }

  return {
    lastingOption: source.describeOption("citations.lasting"),
    findUncitablePaths,
    findUncitableCitations,
    isLasting,
  };
}
