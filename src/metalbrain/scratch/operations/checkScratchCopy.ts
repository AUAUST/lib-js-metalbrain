import { realpath } from "node:fs/promises";

import { isMissingError } from "#metalbrain/files";
import { readScratchIdentity } from "#metalbrain/scratch/operations/readScratchIdentity.ts";
import type { ScratchCopy, ScratchState } from "#metalbrain/scratch/types";

/**
 * Tells whether the directory at `copy`'s path is the one its session created.
 */
export async function checkScratchCopy(
  copy: ScratchCopy,
): Promise<ScratchState> {
  try {
    const [resolved, identity] = await Promise.all([
      realpath(copy.path),
      readScratchIdentity(copy.path),
    ]);

    if (resolved !== copy.path) {
      return {
        state: "unproven",
        reason: `its path now leads to ${resolved} through a symbolic link`,
      };
    }

    const { device, inode, born } = copy.identity;

    return identity.device === device &&
      identity.inode === inode &&
      identity.born === born
      ? { state: "proven" }
      : {
          state: "unproven",
          reason: "another directory took its place since it was created",
        };
  } catch (error) {
    if (isMissingError(error)) {
      return { state: "missing" };
    }

    throw error;
  }
}
