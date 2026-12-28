import type { GithubSnapshot } from "#tools/github";

export type ManifestField = GithubSnapshot["organizations"][string]["fields"][number];
