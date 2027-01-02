import { posix } from "node:path";

import { listTextFiles } from "#instructions/operations/listTextFiles.ts";

/**
 * The file of a text of the package `owner` at `origin`, named by its path among
 * the package's texts without `.md`, with the reference naming it; none when the
 * package exports no such text.
 */
export async function findTextFile(origin: URL, text: string, owner?: string) {
  const [directory = "", ...within] = posix.dirname(text).split("/");

  const files = await listTextFiles(origin, directory, {
    within: within.length === 0 ? undefined : within.join("/"),
    owner,
  });

  return files.find(({ specifier }) => {
    return posix.basename(specifier, ".md") === posix.basename(text);
  });
}
