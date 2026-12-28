import { posix } from "node:path";

import {
  isUnreadReference,
  listReferences,
  type UnreadContribution,
} from "#instructions";
import { skillFileName } from "#runtimes/constants";
import type { Filesystem } from "#project/files";
import type { Directory } from "#types";

/**
 * The skill directories in `directory` installed from a skill left out `unread`.
 */
export async function findUnreadSkills(
  filesystem: Filesystem,
  directory: Directory,
  unread: readonly UnreadContribution[],
): Promise<ReadonlySet<Directory>> {
  const found = new Set<Directory>();

  if (unread.length === 0) {
    return found;
  }

  for (const file of await filesystem.glob(`${directory}/*/${skillFileName}`)) {
    const content = (await filesystem.read(file)) ?? "";

    if (
      listReferences(content).some((reference) => {
        return isUnreadReference(reference, unread);
      })
    ) {
      found.add(posix.dirname(file));
    }
  }

  return found;
}
