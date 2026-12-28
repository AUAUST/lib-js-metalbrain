import { createGithubClient, type GithubClient } from "#tools/github";
import type { PlanningHost } from "#tools/planning/host";
import type { IssueReadContext } from "#tools/planning/reads/types";

/**
 * What reads need from `host`, with one GitHub client created on first use.
 */
export async function resolveIssueReadContext(
  host: PlanningHost,
): Promise<IssueReadContext> {
  const {
    cache,
    git,
    options,
    repositoryOption,
    workspace: { root, filesystem },
  } = host;

  const repository = await git.readRepository(root);

  let created: Promise<GithubClient> | undefined;

  function client() {
    created ??= createGithubClient();

    return created;
  }

  return {
    root,
    filesystem,
    cache,
    repository,
    registry: await options.repositories(),
    repositoryOption,
    client,
  };
}
