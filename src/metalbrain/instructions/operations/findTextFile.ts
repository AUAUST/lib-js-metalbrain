import { posix } from "node:path";

import { listTextFiles } from "#metalbrain/instructions/operations/listTextFiles.ts";

/**
 * The file of a text of the package at `origin`, named by its path among the
 * package's texts without `.md`, with the reference naming it; none when the
 * package exports no such text.
 */
export async function findTextFile(origin: URL, text: string) {
  const [directory = "", ...within] = posix.dirname(text).split("/");

  const files = await listTextFiles(
    origin,
    directory,
    within.length === 0 ? {} : { within: within.join("/") },
  );

  return files.find(({ file }) => {
    return posix.basename(file, ".md") === posix.basename(text);
  });
}
