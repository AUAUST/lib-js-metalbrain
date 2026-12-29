import { runGit } from "#tools/git/operations/runGit.ts";
import { splitNul } from "#tools/git/utils/splitNul.ts";
import type { Directory } from "#types";

/**
 * The paths under `root`, relative to it, that git tracks or would track: tracked
 * files missing on disk included, and nested repositories as one path each.
 *
 * @throws {Error} When git fails, such as outside a repository.
 */
export async function listProjectFiles(
  root: Directory,
): Promise<readonly string[]> {
  const output = await runGit(root, [
    "ls-files",
    "-z",
    "--cached",
    "--others",
    "--exclude-standard",
    "--deduplicate",
  ]);

  return splitNul(output);
}
