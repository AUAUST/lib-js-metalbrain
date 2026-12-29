import { parseRepository } from "#foundation/references";
import { runGit } from "#tools/git";
import type { RepositoryReader } from "#tools/github/ports";
import type { Directory } from "#types";

async function readOriginUrl(root: Directory) {
  try {
    return await runGit(root, ["remote", "get-url", "origin"]);
  } catch {
    // @debt treats any git failure as a missing `origin` remote instead of telling a missing remote from a git failure
    return;
  }
}

async function readOriginRepository(root: Directory) {
  const url = await readOriginUrl(root);

  return url === undefined ? undefined : parseRepository(url.trim());
}

/**
 * Tells a checkout's repository with the `git` command: the one `origin` names.
 */
export const repositoryReader: RepositoryReader = {
  readOriginRepository,
  readRepository: readOriginRepository,
};
