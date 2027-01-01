import { resolve } from "node:path";

import { isWithin } from "#foundation/filesystem";
import { splitCitedPath } from "#project/texts";
import { readRecordGroups } from "#tools/records/store/operations/readRecordGroups.ts";
import { toRecordItems } from "#tools/records/store/utils/toRecordItems.ts";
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
  const keys = Object.keys(kind.fields).filter((key) => {
    return kind.fields[key]?.type === "sites";
  });

  function namesPath(site: string) {
    const cited = resolve(root, splitCitedPath(site).path);

    return paths.some((path) => {
      const changed = resolve(root, path);

      return isWithin(cited, changed) || isWithin(changed, cited);
    });
  }

  const groups = await readRecordGroups(filesystem, kind);

  return groups.some((group) => {
    return (
      group.kind === "invalid" ||
      group.issues.length > 0 ||
      group.entries.some((read) => {
        return (
          !read.valid ||
          keys.some((key) => toRecordItems(read.entry[key]).some(namesPath))
        );
      })
    );
  });
}
