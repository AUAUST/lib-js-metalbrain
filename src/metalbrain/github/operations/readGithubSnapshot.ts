import { parseJson } from "#foundation/json";
import { validate } from "#foundation/validation";
import { resolveWithin } from "#metalbrain/files";
import { githubSnapshotSchema } from "#metalbrain/github/config/schemas/githubSnapshotSchema.ts";
import { locateGithubSnapshot } from "#metalbrain/github/utils/locateGithubSnapshot.ts";
import type { GithubHost } from "#metalbrain/github/ports";
import type { GithubSnapshot } from "#metalbrain/github/types";

export async function readGithubSnapshot({
  workspace,
}: GithubHost): Promise<GithubSnapshot | undefined> {
  const path = resolveWithin(workspace.root, locateGithubSnapshot(workspace));

  const content = await workspace.filesystem.read(path);

  if (content !== undefined) {
    return validate(githubSnapshotSchema, parseJson(content, path), path);
  }
}
