import { entries } from "@auaust/toolkit/object";
import type { EntryShape } from "@auaust/nexus/extensions";

import { instructionDirectories } from "#metalbrain/instructions/constants";
import { listEntryNames } from "#metalbrain/instructions/utils/listEntryNames.ts";

function listPaths(
  entry: EntryShape,
  isListed: (kind: string) => boolean,
): readonly string[] {
  return entries(instructionDirectories).flatMap(([kind, directory]) => {
    return isListed(kind)
      ? listEntryNames(entry).map((name) => `${directory}/${name}`)
      : [];
  });
}

/**
 * The paths the entries `leftOut` of a package may be installed from, of any
 * kind for one of an unknown kind, without those of the entries `kept`.
 */
export function listUnreadPaths(
  leftOut: readonly EntryShape[],
  kept: readonly EntryShape[],
): readonly string[] {
  const known = new Set<string>([
    ...Object.keys(instructionDirectories),
    "document",
    "fact",
  ]);

  function list(entry: EntryShape) {
    const stated = "kind" in entry ? String(entry.kind) : "";

    return listPaths(entry, (kind) => {
      return !known.has(stated) || kind === stated;
    });
  }

  const taken = new Set(kept.flatMap(list));

  return leftOut.flatMap(list).filter((path) => !taken.has(path));
}
