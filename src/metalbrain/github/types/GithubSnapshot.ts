import type { InferOutput } from "valibot";

import type { githubSnapshotSchema } from "#metalbrain/github/config/schemas/githubSnapshotSchema.ts";

export type GithubSnapshot = InferOutput<typeof githubSnapshotSchema>;
