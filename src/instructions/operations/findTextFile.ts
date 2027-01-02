import { posix } from "node:path";

import { listTextFiles } from "#instructions/operations/listTextFiles.ts";

/**
 * The file of a text of the package `owner`, named by its path among the
 * package's texts without `.md`, with the reference naming it, in the first of
 * its `origins` holding it; none when none does.
 */
export async function findTextFile(
  origins: readonly URL[],
  text: string,
  owner?: string,
) {
  const [directory = "", ...within] = posix.dirname(text).split("/");

  for (const origin of origins) {
    const files = await listTextFiles(origin, directory, {
      within: within.length === 0 ? undefined : within.join("/"),
      owner,
    });

    const found = files.find(({ specifier }) => {
      return posix.basename(specifier, ".md") === posix.basename(text);
    });

    if (found !== undefined) {
      return found;
    }
  }
}
