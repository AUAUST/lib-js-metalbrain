import { createGithubClient } from "#tools/github/factories/createGithubClient.ts";
import { fetchGithubSnapshot } from "#tools/github/operations/fetchGithubSnapshot.ts";
import { readGithubSnapshot } from "#tools/github/operations/readGithubSnapshot.ts";
import { locateGithubSnapshot } from "#tools/github/utils/locateGithubSnapshot.ts";
import type { GithubHost } from "#tools/github/ports";
import type { GithubSnapshot } from "#tools/github/types";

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
