import type { HarnessFiles } from "#instructions";
import type { Filesystem } from "#project/files";

/**
 * Lists the instruction files a runtime loads by itself, for the session and
 * each agent installed in the project.
 */
export type RuntimeFiles = (filesystem: Filesystem) => Promise<HarnessFiles>;
