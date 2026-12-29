import type { SyncResults } from "#project/changes/types";
import type { Filesystem } from "#project/files";

/**
 * The project's files with the changes staged to them: writes and removals leave
 * the disk untouched until `flush`.
 *
 * @experimental
 */
export interface StagingFilesystem extends Filesystem {
  /**
   * One result per staged change, in staging order, compared with the content
   * first read: `created`, `synced` or `deleted`.
   */
  changes(): SyncResults;
  /**
   * Drops every staged change, returning them as `changes` lists them.
   */
  discard(): SyncResults;
  /**
   * Writes the staged changes to disk, creating missing directories and deleting
   * those its removals leave empty, then clears and returns them.
   *
   * @throws When a write fails, after restoring the files already written; the
   * changes stay staged.
   */
  flush(): Promise<SyncResults>;
}
