import type { RepositoryReader } from "#metalbrain/github";
import type { IssueCommit } from "#metalbrain/planning/issues/host/types";
import type { Directory, File } from "#types";

/**
 * The reads answered from the Git checkout holding `root`.
 */
export interface GitReader extends RepositoryReader {
  /**
   * Whether a Git repository holds `root`.
   */
  isCheckout(root: Directory): Promise<boolean>;
  /**
   * The hash of the commit `revision` names; `undefined` when it names none.
   */
  readCommit(root: Directory, revision: string): Promise<string | undefined>;
  /**
   * The commits up to `revision` naming issues, newest first.
   */
  listIssueCommits(
    root: Directory,
    revision: string,
  ): Promise<readonly IssueCommit[]>;
  /**
   * The unified diff from the file on disk to `content`, empty when they match.
   */
  diffContent(root: Directory, file: File, content: string): Promise<string>;
}
