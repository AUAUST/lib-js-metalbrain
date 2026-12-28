import { readFile, rename, rm } from "node:fs/promises";
import { join } from "node:path";

import { isMissingFile } from "#metalbrain/hooks";
import { hookNoticesFile } from "#metalbrain/hooks/constants";
import type { Directory } from "#types";

/**
 * Takes the notices waiting in a session's stats `directory`, so that of several
 * hooks running at once one alone tells them, `undefined` when none waits.
 */
export async function takeHookNotices(
  directory: Directory,
): Promise<string | undefined> {
  const taken = join(directory, `${process.pid}.${hookNoticesFile}`);

  try {
    // @debt a notice a subagent's hook is writing at this very moment can miss the read below and be lost, though its call stays recorded
    await rename(join(directory, hookNoticesFile), taken);
  } catch (error) {
    if (isMissingFile(error)) {
      return;
    }

    throw error;
  }

  const text = await readFile(taken, "utf-8");

  await rm(taken);

  return text.trimEnd();
}
