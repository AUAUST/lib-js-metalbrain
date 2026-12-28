import type { Reporter } from "@auaust/extendo/reports";

import type { RepositoryReader } from "#metalbrain/github/ports/RepositoryReader.ts";
import type { DisclosurePolicy } from "#metalbrain/texts";
import type { Workspace } from "#metalbrain/workspace";

/**
 * What handling a project's GitHub repositories needs from the program running it.
 */
export interface GithubHost {
  /**
   * The workspace holding the snapshot.
   */
  readonly workspace: Workspace;
  /**
   * The project's options it reads.
   */
  readonly options: {
    /**
     * The registered repositories, as `owner/repo` by short name.
     */
    repositories(): Promise<ReadonlyMap<string, string>>;
  };
  /**
   * Where the host states the current repository, as messages say it.
   */
  readonly repositoryOption: string;
  /**
   * Where it reports what it does.
   */
  readonly reporter: Reporter;
  /**
   * Tells the current repository.
   */
  readonly git: RepositoryReader;
  /**
   * Which repositories a write may reference, by the repository it goes to.
   */
  readonly disclosure: DisclosurePolicy;
}
