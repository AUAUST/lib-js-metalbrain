import { fetchLabelDiff } from "#metalbrain/github/operations/fetchLabelDiff.ts";
import { refreshGithubSnapshot } from "#metalbrain/github/operations/refreshGithubSnapshot.ts";
import type { GithubHost } from "#metalbrain/github/ports";
import type { DeclaredLabel, GithubClient } from "#metalbrain/github/types";

export async function pruneLabels(
  host: GithubHost,
  client: GithubClient,
  declared: Readonly<Record<string, DeclaredLabel>>,
): Promise<{
  readonly deleted: readonly string[];
  readonly refreshed: boolean;
}> {
  const { route, diff } = await fetchLabelDiff(host, client, declared);

  if (diff.extra.length === 0) {
    return { deleted: diff.extra, refreshed: false };
  }

  for (const name of diff.extra) {
    await client.request("DELETE /repos/{owner}/{repo}/labels/{name}", {
      ...route,
      name,
    });
  }

  const refreshed = await refreshGithubSnapshot(host, client);

  return { deleted: diff.extra, refreshed };
}
