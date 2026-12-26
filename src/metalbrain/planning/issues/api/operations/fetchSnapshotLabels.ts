import { fetchRepositoryLabels } from "#metalbrain/planning/issues/api/operations/fetchRepositoryLabels.ts";
import { sortByName } from "#metalbrain/planning/issues/api/utils/sortByName.ts";
import type {
  GithubClient,
  GithubSnapshot,
} from "#metalbrain/planning/issues/api/types";

type SnapshotLabel = NonNullable<
  GithubSnapshot["repositories"][string]["labels"]
>[number];

/**
 * The labels of `repository` on GitHub, as a snapshot holds them.
 */
export async function fetchSnapshotLabels(
  client: GithubClient,
  repository: string,
): Promise<SnapshotLabel[]> {
  const labels = await fetchRepositoryLabels(client, repository);

  return sortByName(
    labels.map(({ id, node_id, name, description }) => {
      return {
        id,
        nodeId: node_id,
        name,
        description,
      };
    }),
  );
}
