import { runGit } from "#metalbrain/git";
import type { Directory } from "#types";

const worktreeField = "worktree ";

/**
 * The worktrees the Git repository `repository` registers.
 */
export async function listRegisteredWorktrees(
  repository: Directory,
): Promise<readonly Directory[]> {
  const output = await runGit(repository, [
    "--git-dir",
    repository,
    "worktree",
    "list",
    "--porcelain",
    "-z",
  ]);

  return output
    .split("\0")
    .filter((field) => field.startsWith(worktreeField))
    .map((field) => field.slice(worktreeField.length));
}
