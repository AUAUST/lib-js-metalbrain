import type { GithubSnapshot } from "#metalbrain/github";

export type ManifestField = GithubSnapshot["organizations"][string]["fields"][number];
