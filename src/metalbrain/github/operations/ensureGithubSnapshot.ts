import { createGithubClient } from "#metalbrain/github/factories/createGithubClient.ts";
import { fetchGithubSnapshot } from "#metalbrain/github/operations/fetchGithubSnapshot.ts";
import { readGithubSnapshot } from "#metalbrain/github/operations/readGithubSnapshot.ts";
import { locateGithubSnapshot } from "#metalbrain/github/utils/locateGithubSnapshot.ts";
import type { GithubHost } from "#metalbrain/github/ports";
import type { GithubSnapshot } from "#metalbrain/github/types";

export async function ensureGithubSnapshot(
  host: GithubHost,
): Promise<GithubSnapshot> {
  const file = locateGithubSnapshot(host.workspace);

  const existing = await readGithubSnapshot(host);

  if (existing !== undefined) {
    return existing;
  }

  host.reporter.info(`No GitHub snapshot at ${file}: fetching it`);

  await fetchGithubSnapshot(host, await createGithubClient());

  const fetched = await readGithubSnapshot(host);

  if (fetched === undefined) {
    throw new Error(`Fetching the GitHub snapshot wrote nothing at ${file}`);
  }

  return fetched;
}
