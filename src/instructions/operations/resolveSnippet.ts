import { pathExists } from "#foundation/filesystem";
import type { Directory, File } from "#types";

function isRelative(reference: string): boolean {
  return reference.startsWith("./") || reference.startsWith("../");
}

/**
 * The project's snippet overriding a reference, none for a relative one.
 */
export async function resolveSnippet(
  resolve: (...paths: string[]) => string,
  snippetsDir: Directory | undefined,
  reference: string,
): Promise<File | null> {
  if (snippetsDir === undefined || isRelative(reference)) {
    return null;
  }

  const snippet = resolve(snippetsDir, reference);

  return (await pathExists(snippet)) ? snippet : null;
}
