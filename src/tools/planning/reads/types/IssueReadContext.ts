import type { Filesystem } from "#project/files";
import type { GithubClient } from "#tools/github";
import type { StemContext } from "#tools/planning/reads/types/StemContext.ts";
import type { Directory } from "#types";

export interface IssueReadContext extends StemContext {
  readonly root: Directory;
  readonly filesystem: Filesystem;
  readonly cache: Directory;
  client(): Promise<GithubClient>;
}
