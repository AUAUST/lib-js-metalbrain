import { findTextFile } from "#instructions/operations/findTextFile.ts";
import type { File } from "#types";

/**
 * The file of a text of the package `owner`, named by its path among the package's
 * texts without `.md`, in the first of its `origins` holding it.
 *
 * @throws {Error} None holds the text.
 */
export async function getTextFile(
  origins: readonly URL[],
  text: string,
  owner: string,
): Promise<File> {
  const found = await findTextFile(origins, text, owner);

  if (found !== undefined) {
    return found.file;
  }

  throw new Error(
    `No text ${text}.md is exported by ${origins
      .map(({ href }) => {
        return href;
      })
      .join(", ")}`,
  );
}
