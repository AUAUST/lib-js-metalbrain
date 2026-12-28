import { parseRepository } from "#foundation/references";
import { runGit } from "#metalbrain/git";
import type { RepositoryReader } from "#metalbrain/github/ports";
import type { Directory } from "#types";

async function readOriginUrl(root: Directory) {
  try {
    const url = await runGit(root, ["remote", "get-url", "origin"]);

    return url.trim();
  } catch {
    // @debt treats any git failure as a missing `origin` remote instead of telling a missing remote from a git failure
    return;
  }
}

/**
 * Tells a checkout's repository with the `git` command: the one `origin` names.
 */
export const repositoryReader: RepositoryReader = {
  readOriginUrl,
  async readRepository(root) {
    const url = await readOriginUrl(root);

    return url === undefined ? undefined : parseRepository(url);
  },
};
