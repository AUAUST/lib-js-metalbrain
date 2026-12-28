import { keys } from "@auaust/toolkit/object";

import { fetchRepositoryLabels } from "#tools/github/operations/fetchRepositoryLabels.ts";
import { diffLabels } from "#tools/github/utils/diffLabels.ts";
import { requireCurrentRepository } from "#tools/github/utils/requireCurrentRepository.ts";
import { splitRepository } from "#tools/github/utils/splitRepository.ts";
import type { GithubHost } from "#tools/github/ports";
import type {
  DeclaredLabel,
  GithubClient,
  LabelDiff,
} from "#tools/github/types";

export async function fetchLabelDiff(
  { git, workspace, repositoryOption }: GithubHost,
  client: GithubClient,
  declared: Readonly<Record<string, DeclaredLabel>>,
): Promise<{
  readonly route: { readonly owner: string; readonly repo: string };
  readonly diff: LabelDiff;
}> {
  if (keys(declared).length === 0) {
    throw new Error(
      "github.labels is empty: declare the repository's labels first",
    );
  }

  const repository = requireCurrentRepository(
    await git.readRepository(workspace.root),
    "Reading labels",
    { option: repositoryOption },
  );

  const existing = await fetchRepositoryLabels(client, repository);

  return {
    route: splitRepository(repository),
    diff: diffLabels(declared, existing),
  };
}
