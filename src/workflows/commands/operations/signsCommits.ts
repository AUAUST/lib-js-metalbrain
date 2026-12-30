import { pathExists } from "#foundation/filesystem";
import { runGit } from "#tools/git";
import type { Directory } from "#types";

/**
 * Whether Git's configuration signs the commits made in `directory`, `false`
 * where there is none.
 *
 * @throws {Error} When git fails.
 */
export async function signsCommits(directory: Directory): Promise<boolean> {
  if (!(await pathExists(directory))) {
    return false;
  }

  const signs = await runGit(directory, [
    "config",
    "--type=bool",
    "--default=false",
    "--get",
    "commit.gpgsign",
  ]);

  return signs.trim() === "true";
}
