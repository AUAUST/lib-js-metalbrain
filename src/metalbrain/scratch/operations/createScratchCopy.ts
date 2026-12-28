import { randomBytes } from "node:crypto";
import { mkdtemp, realpath, rmdir } from "node:fs/promises";
import { join } from "node:path";

import { writeFileAtomically } from "#metalbrain/files";
import { readScratchIdentity } from "#metalbrain/scratch/operations/readScratchIdentity.ts";
import { resolveScratchRecord } from "#metalbrain/scratch/utils/resolveScratchRecord.ts";
import type { ScratchCopy } from "#metalbrain/scratch/types";
import type { Directory } from "#types";

/**
 * Creates an empty directory in `parent` and records under the stats directory
 * `directory` that `session` did, returning the ID its removal takes.
 *
 * @throws When `parent` is missing, or the record cannot be written,
 * leaving no directory.
 */
export async function createScratchCopy(
  directory: Directory,
  {
    parent,
    session,
    outside,
  }: {
    parent: Directory;
    session: string;
    outside?: string | undefined;
  },
): Promise<{ id: string; copy: ScratchCopy }> {
  const id = randomBytes(6).toString("hex");

  const record = resolveScratchRecord(directory, session, id);

  const path = await mkdtemp(join(await realpath(parent), "scratch-"));

  try {
    const copy: ScratchCopy = {
      path,
      identity: await readScratchIdentity(path),
      session,
      created: new Date().toISOString(),
      outside,
    };

    await writeFileAtomically(
      record,
      `${JSON.stringify(copy, undefined, 2)}\n`,
    );

    return { id, copy };
  } catch (error) {
    await rmdir(path);

    throw error;
  }
}
