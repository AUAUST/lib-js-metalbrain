import { createHash } from "node:crypto";

import { readTextFile } from "#metalbrain/files";
import { checkScratchCopy } from "#metalbrain/scratch/operations/checkScratchCopy.ts";
import { findUnsavedWork } from "#metalbrain/scratch/operations/findUnsavedWork.ts";
import { listDependentWorktrees } from "#metalbrain/scratch/operations/listDependentWorktrees.ts";
import { readScratchContent } from "#metalbrain/scratch/operations/readScratchContent.ts";
import { parseScratchCopy } from "#metalbrain/scratch/utils/parseScratchCopy.ts";
import { resolveScratchRecord } from "#metalbrain/scratch/utils/resolveScratchRecord.ts";
import type { ScratchRemoval } from "#metalbrain/scratch/types";
import type { Directory } from "#types";

/**
 * Previews the removal of the scratch copy `session` created as `id`, `undefined`
 * when its directory is gone already.
 *
 * @throws When nothing proves the session created what is there, or removing
 * it would reach past it.
 */
export async function previewScratchRemoval(
  directory: Directory,
  { session, id, project }: { session: string; id: string; project: Directory },
): Promise<ScratchRemoval | undefined> {
  const file = resolveScratchRecord(directory, session, id);

  const text = await readTextFile(file);

  if (text === undefined) {
    throw new Error(
      `No scratch copy ${id} recorded by this session in this project: only the session that created one removes it, by the ID its creation printed`,
    );
  }

  const copy = parseScratchCopy(text, file);

  const { path } = copy;

  const check = await checkScratchCopy(copy);

  if (check.state === "missing") {
    return;
  }

  if (check.state === "unproven") {
    throw new Error(`${path} stays: ${check.reason}`);
  }

  const content = await readScratchContent(path);

  if (content.mounts.length > 0) {
    throw new Error(
      `${path} stays: another volume is mounted at ${content.mounts.join(", ")}`,
    );
  }

  for (const repository of content.repositories) {
    const dependent = await listDependentWorktrees(path, repository);

    if (dependent.length > 0) {
      throw new Error(
        `${path} stays: it holds the repository of ${dependent.join(", ")}`,
      );
    }
  }

  const unsaved = await findUnsavedWork(path, content, project);

  const stamp = createHash("sha256")
    .update(JSON.stringify([copy, unsaved]))
    .digest("hex")
    .slice(0, 12);

  return {
    copy,
    content,
    unsaved,
    stamp,
  };
}
