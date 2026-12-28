import { runGit } from "#metalbrain/git";
import type { Directory } from "#types";

/**
 * The directory holding the repository of the checkout `checkout`.
 */
export async function readCommonDirectory(
  checkout: Directory,
): Promise<Directory> {
  const output = await runGit(checkout, [
    "rev-parse",
    "--path-format=absolute",
    "--git-common-dir",
  ]);

  return output.trimEnd();
}
