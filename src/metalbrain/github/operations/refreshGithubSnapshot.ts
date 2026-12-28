import { fetchGithubSnapshot } from "#metalbrain/github/operations/fetchGithubSnapshot.ts";
import { readGithubSnapshot } from "#metalbrain/github/operations/readGithubSnapshot.ts";
import type { GithubHost } from "#metalbrain/github/ports";
import type { GithubClient } from "#metalbrain/github/types";

export async function refreshGithubSnapshot(
  host: GithubHost,
  client: GithubClient,
): Promise<boolean> {
  if ((await readGithubSnapshot(host)) === undefined) {
    return false;
  }

  await fetchGithubSnapshot(host, client);

  return true;
}
