import type { SyncStatus } from "#project/changes/types";
import type { File } from "#types";

/**
 * A file a sync changed, or would change, with what happened to it.
 */
export interface SyncResult {
  file: File;
  status: SyncStatus;
}
