import { isWithin, pathExists } from "#metalbrain/files";
import { listRegisteredWorktrees } from "#metalbrain/scratch/operations/listRegisteredWorktrees.ts";
import { readCommonDirectory } from "#metalbrain/scratch/operations/readCommonDirectory.ts";
import type { Directory } from "#types";

/**
 * The worktrees outside `root` whose repository is `repository`, inside it, and
 * which would break without it; not those a copied repository only names.
 */
export async function listDependentWorktrees(
  root: Directory,
  repository: Directory,
): Promise<readonly Directory[]> {
  const dependent: Directory[] = [];

  for (const worktree of await listRegisteredWorktrees(repository)) {
    if (isWithin(root, worktree) || !(await pathExists(worktree))) {
      continue;
    }

    if (isWithin(root, await readCommonDirectory(worktree))) {
      dependent.push(worktree);
    }
  }

  return dependent;
}
