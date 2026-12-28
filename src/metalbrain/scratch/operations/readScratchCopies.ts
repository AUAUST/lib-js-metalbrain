import { readdir } from "node:fs/promises";
import { join } from "node:path";

import { isMissingError, readTextFile } from "#metalbrain/files";
import { scratchRecordSuffix } from "#metalbrain/scratch/constants";
import { parseScratchCopy } from "#metalbrain/scratch/utils/parseScratchCopy.ts";
import type { ScratchCopy } from "#metalbrain/scratch/types";
import type { Directory } from "#types";

async function listFiles(directory: Directory): Promise<readonly string[]> {
  try {
    return await readdir(directory, { recursive: true });
  } catch (error) {
    if (isMissingError(error)) {
      return [];
    }

    throw error;
  }
}

/**
 * The scratch copies recorded under the stats directory `directory`, by every
 * session, the oldest first.
 */
export async function readScratchCopies(
  directory: Directory,
): Promise<readonly ScratchCopy[]> {
  const files = await listFiles(directory);

  const copies = await Promise.all(
    files
      .filter((file) => file.endsWith(scratchRecordSuffix))
      .map(async (file) => {
        const text = await readTextFile(join(directory, file));

        return text === undefined ? [] : [parseScratchCopy(text, file)];
      }),
  );

  return copies.flat().toSorted((left, right) => {
    return left.created.localeCompare(right.created);
  });
}
