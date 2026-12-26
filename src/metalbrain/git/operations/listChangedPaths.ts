import { resolveCommit } from "#metalbrain/git/operations/resolveCommit.ts";
import { runGit } from "#metalbrain/git/operations/runGit.ts";
import type { Directory, File } from "#types";

/**
 * The files under `root` that differ between the commit `base` and `HEAD`,
 * those deleted or renamed since included, or `undefined` when the repository
 * lacks `base`.
 *
 * @throws {Error} When git fails, such as outside a repository.
 */
export async function listChangedPaths(
  root: Directory,
  base: string,
): Promise<readonly File[] | undefined> {
  if ((await resolveCommit(root, base)) === undefined) {
    return;
  }

  const output = await runGit(root, [
    "diff",
    "--name-only",
    "-z",
    "--no-renames",
    "--no-ext-diff",
    "--relative",
    base,
    "HEAD",
  ]);

  return output.split("\0").filter((file) => file !== "");
}
