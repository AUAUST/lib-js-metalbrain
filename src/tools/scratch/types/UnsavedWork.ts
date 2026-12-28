import type { File } from "#types";

/**
 * The work in a scratch copy that removing it would lose.
 */
export interface UnsavedWork {
  /**
   * The uncommitted files by absolute path, each with a stamp every write renews.
   */
  readonly files: Readonly<Record<File, string>>;
  /**
   * The commits neither a remote nor the project's own repository holds.
   */
  readonly commits: readonly string[];
}
