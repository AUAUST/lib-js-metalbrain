import { parseRepository } from "#foundation/references";
import type { RepositoryReader } from "#metalbrain/github/ports";
import type { Directory } from "#types";

export async function readOriginRepository(
  git: RepositoryReader,
  root: Directory,
): Promise<string | undefined> {
  const url = await git.readOriginUrl(root);

  return url === undefined ? undefined : parseRepository(url);
}
