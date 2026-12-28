import type { fetchRepositoryLabels } from "#metalbrain/github/operations/fetchRepositoryLabels.ts";

export type RepositoryLabel = Awaited<
  ReturnType<typeof fetchRepositoryLabels>
>[number];
