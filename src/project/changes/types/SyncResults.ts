import type { SyncResult } from "#project/changes/types";

/**
 * The files a sync changed, or would change, one result per file.
 */
export type SyncResults = readonly SyncResult[];
