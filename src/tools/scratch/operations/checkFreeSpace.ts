import { statfs } from "node:fs/promises";

import { freeSpaceFloor } from "#tools/scratch/constants";
import { formatBytes } from "#tools/scratch/utils/formatBytes.ts";
import type { Directory } from "#types";

/**
 * @throws When the volume of `directory` has less free space than the floor.
 */
export async function checkFreeSpace(directory: Directory): Promise<void> {
  const { bavail, bsize } = await statfs(directory);

  const free = bavail * bsize;

  if (free < freeSpaceFloor) {
    throw new Error(
      `The volume of ${directory} has ${formatBytes(free)} free, below the ${formatBytes(freeSpaceFloor)} a scratch copy requires: remove the scratch copies you no longer need, or report the full disk`,
    );
  }
}
