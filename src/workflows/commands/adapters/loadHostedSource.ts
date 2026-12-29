import type { Reporter } from "@auaust/extendo/reports";

import { createCheckedSource } from "#workflows/commands/adapters/createCheckedSource.ts";
import { loadConfig } from "#workflows/config";
import type { StagingFilesystem } from "#project/changes";
import type { Directory } from "#types";
import type { ProjectSource } from "#workflows/commands/ports";

/**
 * The project metalbrain's own config at `root` states, over the files a host
 * has staged there, or `undefined` when `root` itself holds none.
 *
 * @throws {Error} The config is invalid.
 */
export async function loadHostedSource(
  root: Directory,
  options: {
    /**
     * Where the project reports.
     */
    readonly reporter: Reporter;
    /**
     * Holds the files the host has staged, and the writes of the sync.
     */
    readonly filesystem: StagingFilesystem;
  },
): Promise<ProjectSource | undefined> {
  const config = await loadConfig(root);

  return config?.root === root
    ? createCheckedSource(config, options)
    : undefined;
}
