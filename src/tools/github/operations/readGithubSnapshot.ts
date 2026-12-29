import { resolveWithin } from "#foundation/filesystem";
import { parseJson } from "#foundation/json";
import { validate } from "#foundation/validation";
import { githubSnapshotSchema } from "#tools/github/config/schemas/githubSnapshotSchema.ts";
import { locateGithubSnapshot } from "#tools/github/utils/locateGithubSnapshot.ts";
import type { GithubHost } from "#tools/github/ports";
import type { GithubSnapshot } from "#tools/github/types";

export async function readGithubSnapshot({
  workspace,
}: GithubHost): Promise<GithubSnapshot | undefined> {
  const path = resolveWithin(workspace.root, locateGithubSnapshot(workspace));

  const content = await workspace.filesystem.read(path);

  if (content !== undefined) {
    return validate(githubSnapshotSchema, parseJson(content, path), path);
  }
}
