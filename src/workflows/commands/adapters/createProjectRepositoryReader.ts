import { repositoryReader, type RepositoryReader } from "#tools/github";
import type { ProjectSource } from "#workflows/commands/ports";

/**
 * Metalbrain's reader of a checkout's repository, the one `source` states
 * answering for its own root before the one `origin` names.
 */
export function createProjectRepositoryReader(
  source: ProjectSource,
): RepositoryReader {
  return {
    ...repositoryReader,
    async readRepository(root) {
      if (root === source.root) {
        const { repository } = await source.loadGithub();

        if (repository !== undefined) {
          return repository;
        }
      }

      return repositoryReader.readRepository(root);
    },
  };
}
