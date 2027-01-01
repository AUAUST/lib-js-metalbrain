import { resolve } from "node:path";

import { isWithin } from "#foundation/filesystem";
import { readRecordGroups } from "#tools/records/store/operations/readRecordGroups.ts";
import { listRecordPaths } from "#tools/records/store/utils/listRecordPaths.ts";
import type { Filesystem } from "#project/files";
import type { RecordKind } from "#tools/records/store/types";
import type { Directory, File } from "#types";

/**
 * Whether a site of `kind` names one of `paths`, from `root`, a directory
 * holding one or a path under one; so too when a group or entry is invalid,
 * whose sites cannot be told.
 */
export async function citesPaths(
  filesystem: Filesystem,
  kind: RecordKind,
  {
    root,
    paths,
  }: {
    readonly root: Directory;
    readonly paths: readonly (Directory | File)[];
  },
): Promise<boolean> {
  const changed = paths.map((path) => resolve(root, path));

  function namesChanged(site: string) {
    const cited = resolve(root, site);

    return changed.some((path) => {
      return isWithin(cited, path) || isWithin(path, cited);
    });
  }

  const groups = await readRecordGroups(filesystem, kind);

  return groups.some((group) => {
    return (
      group.kind === "invalid" ||
      group.issues.length > 0 ||
      group.entries.some((read) => {
        return (
          !read.valid || listRecordPaths(kind, read.entry).some(namesChanged)
        );
      })
    );
  });
}
