import type { GithubClient } from "#metalbrain/github/types/GithubClient.ts";

// @debt `repository` is an `<owner>/<repo>` string every route splits with `splitRepository`; the access should carry the owner and name already parsed
export interface GithubAccess {
  readonly repository: string;
  readonly client: GithubClient;
}
