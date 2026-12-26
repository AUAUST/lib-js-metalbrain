import { runGit } from "#metalbrain/git/operations/runGit.ts";
import type { Directory } from "#types";

/**
 * The abbreviated hash of the commit `revision` names in the repository of
 * `root`, `undefined` when it names none there.
 */
export async function resolveCommit(
  root: Directory,
  revision: string,
): Promise<string | undefined> {
  const output = await runGit(
    root,
    [
      "rev-parse",
      "--verify",
      "--quiet",
      "--short=12",
      "--end-of-options",
      `${revision}^0`,
    ],
    { passing: [0, 1] },
  );

  return output.trim() || undefined;
}
