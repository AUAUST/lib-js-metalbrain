import { fetchGithubSnapshot } from "#tools/github/operations/fetchGithubSnapshot.ts";
import { readGithubSnapshot } from "#tools/github/operations/readGithubSnapshot.ts";
import type { GithubHost } from "#tools/github/ports";
import type { GithubClient } from "#tools/github/types";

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
