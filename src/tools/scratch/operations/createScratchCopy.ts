import { randomBytes } from "node:crypto";
import { mkdtemp, realpath, rm } from "node:fs/promises";
import { join } from "node:path";

import { writeFileAtomically } from "#foundation/filesystem";
import { checkFreeSpace } from "#tools/scratch/operations/checkFreeSpace.ts";
import { copyProjectFiles } from "#tools/scratch/operations/copyProjectFiles.ts";
import { readScratchIdentity } from "#tools/scratch/operations/readScratchIdentity.ts";
import { resolveScratchRecord } from "#tools/scratch/utils/resolveScratchRecord.ts";
import type { ScratchCopy } from "#tools/scratch/types";
import type { Directory } from "#types";

/**
 * Creates a directory in `parent` and records under the stats directory
 * `directory` that `session` did, returning the ID its removal takes. It holds
 * the files git tracks or would track in the project directory `from`, when
 * given, but the nested repositories returned as `skipped`.
 *
 * @throws When `parent` is missing, its volume is short of free space, or the
 * record or a copy fails, leaving neither directory nor record.
 */
export async function createScratchCopy(
  directory: Directory,
  {
    parent,
    session,
    outside,
    from,
  }: {
    parent: Directory;
    session: string;
    outside?: string | undefined;
    from?: Directory | undefined;
  },
): Promise<{ id: string; copy: ScratchCopy; skipped: readonly string[] }> {
  const id = randomBytes(6).toString("hex");

  const record = resolveScratchRecord(directory, session, id);

  const location = await realpath(parent);

  await checkFreeSpace(location);

  const path = await mkdtemp(join(location, "scratch-"));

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

    const skipped = from === undefined
      ? []
      : await copyProjectFiles(from, path);

    return {
      id,
      copy,
      skipped,
    };
  } catch (error) {
    await rm(path, { recursive: true, force: true });

    await rm(record, { force: true });

    throw error;
  }
}
