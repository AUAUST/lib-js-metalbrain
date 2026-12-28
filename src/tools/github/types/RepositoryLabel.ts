import type { fetchRepositoryLabels } from "#tools/github/operations/fetchRepositoryLabels.ts";

export type RepositoryLabel = Awaited<
  ReturnType<typeof fetchRepositoryLabels>
>[number];
