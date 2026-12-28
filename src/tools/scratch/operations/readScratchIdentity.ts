import { lstat } from "node:fs/promises";

import type { ScratchCopy } from "#tools/scratch/types";
import type { Directory } from "#types";

export async function readScratchIdentity(
  path: Directory,
): Promise<ScratchCopy["identity"]> {
  const { dev, ino, birthtimeNs } = await lstat(path, { bigint: true });

  return {
    device: String(dev),
    inode: String(ino),
    born: String(birthtimeNs),
  };
}
