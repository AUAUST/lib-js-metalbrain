import { findTextFile } from "#metalbrain/instructions/operations/findTextFile.ts";
import type { File } from "#types";

/**
 * The file of a text of the package at `origin`, named by its path among the
 * package's texts without `.md`.
 *
 * @throws {Error} The package exports no such text.
 */
export async function getTextFile(origin: URL, text: string): Promise<File> {
  const found = await findTextFile(origin, text);

  if (found === undefined) {
    throw new Error(`No text ${text}.md is exported by ${origin.href}`);
  }

  return found.file;
}
