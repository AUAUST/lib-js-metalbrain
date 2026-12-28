import type { RepositoryReader } from "#metalbrain/github/ports";
import type { Directory } from "#types";

/**
 * The GitHub owners whose repositories agents may write to: the `configured`
 * ones, otherwise the owner of the current repository of `root`, none when it
 * has no GitHub repository.
 */
export async function resolveOwners({
  git,
  root,
  configured,
}: {
  git: RepositoryReader;
  root: Directory;
  configured: readonly string[] | undefined;
}): Promise<readonly string[]> {
  if (configured !== undefined) {
    return configured;
  }

  const repository = await git.readRepository(root);

  const owner = repository?.split("/")[0];

  return owner === undefined ? [] : [owner];
}
