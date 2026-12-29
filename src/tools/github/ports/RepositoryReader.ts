import type { Directory } from "#types";

/**
 * Tells the GitHub repository a checkout is of.
 */
export interface RepositoryReader {
  /**
   * The GitHub repository the `origin` remote of `root` names, as `owner/repo`;
   * `undefined` without one.
   */
  readOriginRepository(root: Directory): Promise<string | undefined>;
  /**
   * The current GitHub repository of `root`, as `owner/repo`: the one the host
   * states, otherwise the one `origin` names; `undefined` without either.
   */
  readRepository(root: Directory): Promise<string | undefined>;
}
