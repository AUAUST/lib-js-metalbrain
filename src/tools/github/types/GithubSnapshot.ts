import type { InferOutput } from "valibot";

import type { githubSnapshotSchema } from "#tools/github/config/schemas/githubSnapshotSchema.ts";

export type GithubSnapshot = InferOutput<typeof githubSnapshotSchema>;
