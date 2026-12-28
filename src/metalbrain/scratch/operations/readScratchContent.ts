import { lstat, readdir } from "node:fs/promises";
import { join } from "node:path";

import { gitDirectory } from "#metalbrain/git/constants";
import type { ScratchContent } from "#metalbrain/scratch/types";
import type { Directory } from "#types";

const blockSize = 512;

const repositoryEntries = ["HEAD", "objects", "refs"];

/**
 * Reads what the directory at `root` holds, following no symbolic link and
 * entering no mounted volume.
 */
export async function readScratchContent(
  root: Directory,
): Promise<ScratchContent> {
  const { dev: device } = await lstat(root);

  const checkouts: { path: Directory; linked: boolean }[] = [];
  const repositories: Directory[] = [];
  const mounts: Directory[] = [];

  let entries = 0;
  let bytes = 0;

  const pending: Directory[] = [root];

  for (
    let directory = pending.pop();
    directory !== undefined;
    directory = pending.pop()
  ) {
    const names = await readdir(directory);

    if (repositoryEntries.every((name) => names.includes(name))) {
      repositories.push(directory);
    }

    const found = await Promise.all(
      names.map(async (name) => {
        const path = join(directory, name);

        return {
          name,
          path,
          stats: await lstat(path),
        };
      }),
    );

    for (const { name, path, stats } of found) {
      entries += 1;
      bytes += stats.blocks * blockSize;

      if (name === gitDirectory) {
        checkouts.push({ path: directory, linked: stats.isFile() });
      }

      if (stats.dev !== device) {
        mounts.push(path);
      } else if (stats.isDirectory()) {
        pending.push(path);
      }
    }
  }

  return {
    entries,
    bytes,
    checkouts: checkouts.toSorted((left, right) => {
      return left.path.localeCompare(right.path);
    }),
    repositories: repositories.toSorted((left, right) => {
      return left.localeCompare(right);
    }),
    mounts,
  };
}
