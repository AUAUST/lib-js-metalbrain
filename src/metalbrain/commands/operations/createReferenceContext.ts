import {
  repositoryReader,
  type GithubHost,
  type RepositoryReader,
} from "#metalbrain/github";
import type { ReferenceContext } from "#foundation/references";
import type { Directory } from "#types";

/**
 * The context issue references resolve in: the repository of `root` `git` tells,
 * otherwise the one `origin` names, and the registered ones, `loadOptions` called
 * only once a short name needs them.
 */
export function createReferenceContext(
  git: Pick<RepositoryReader, "readRepository">,
  root: Directory,
  loadOptions: () => Promise<GithubHost["options"]>,
): ReferenceContext {
  async function repository() {
    return (
      (await git.readRepository(root)) ??
      (await repositoryReader.readRepository(root))
    );
  }

  async function registry() {
    const { repositories } = await loadOptions();

    return repositories();
  }

  return { repository, registry };
}
