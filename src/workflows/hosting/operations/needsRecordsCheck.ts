import { resolve } from "node:path";

import { createIgnoreMatcher } from "#tools/git";
import { recordFiles, recordKinds } from "#tools/records/kinds/constants";
import { citesPaths } from "#tools/records/store";
import { openedProjects } from "#workflows/hosting/services/openedProjects.ts";
import type { HostedProject } from "#workflows/hosting/types";

/**
 * Whether a change to `files` may alter what `checkRecords` answers: one of them
 * is a record file, metalbrain's config file, or a file a record cites. What the
 * config file imports, and the installed packages, are the host's to follow.
 *
 * @throws {Error} A record file is listed but unreadable.
 */
export async function needsRecordsCheck(
  project: HostedProject,
  {
    files,
  }: {
    /**
     * The files written, moved or removed, from the project's root, a moved
     * one by both its paths.
     */
    readonly files: readonly string[];
  },
): Promise<boolean> {
  const { root, configFile, filesystem } = openedProjects.read(project);

  const isRecordFile = createIgnoreMatcher(recordFiles);

  const isRead = files.some((file) => {
    return isRecordFile(file) || resolve(root, file) === configFile;
  });

  if (isRead) {
    return true;
  }

  for (const kind of recordKinds) {
    if (await citesPaths(filesystem, kind, { root, paths: files })) {
      return true;
    }
  }

  return false;
}
