import { rm } from "node:fs/promises";

import { isWithin } from "#foundation/filesystem";
import { runGit } from "#tools/git";
import { checkScratchCopy } from "#tools/scratch/operations/checkScratchCopy.ts";
import { listRegisteredWorktrees } from "#tools/scratch/operations/listRegisteredWorktrees.ts";
import { previewScratchRemoval } from "#tools/scratch/operations/previewScratchRemoval.ts";
import { readCommonDirectory } from "#tools/scratch/operations/readCommonDirectory.ts";
import { hasUnsavedWork } from "#tools/scratch/utils/hasUnsavedWork.ts";
import { resolveScratchRecord } from "#tools/scratch/utils/resolveScratchRecord.ts";
import type { ScratchContent } from "#tools/scratch/types";
import type { Directory } from "#types";

/**
 * Removes through git the worktrees in `root` of repositories outside it, which
 * would otherwise go on registering them.
 */
async function removeWorktrees(
  root: Directory,
  { checkouts }: ScratchContent,
): Promise<void> {
  for (const { path } of checkouts.filter(({ linked }) => linked)) {
    const repository = await readCommonDirectory(path);

    if (isWithin(root, repository)) {
      continue;
    }

    const registered = await listRegisteredWorktrees(repository);

    if (registered.includes(path)) {
      await runGit(repository, [
        "--git-dir",
        repository,
        "worktree",
        "remove",
        "--force",
        path,
      ]);
    }
  }
}

/**
 * Removes the scratch copy `session` created as `id`, then its record, once
 * `confirm` holds the stamp of its current preview; unsaved work only when
 * `discardUnsaved` accepts losing it.
 *
 * @throws When the preview refuses, changed since `confirm`, or shows unsaved
 * work not accepted as lost.
 */
export async function removeScratchCopy(
  directory: Directory,
  {
    confirm,
    discardUnsaved,
    ...target
  }: {
    session: string;
    id: string;
    project: Directory;
    confirm: string;
    discardUnsaved: boolean;
  },
): Promise<void> {
  const preview = await previewScratchRemoval(directory, target);

  if (preview !== undefined) {
    const { copy, content, unsaved, stamp } = preview;

    if (stamp !== confirm) {
      throw new Error(
        `${copy.path} stays: ${confirm} confirms no preview of its current state; preview its removal again`,
      );
    }

    if (hasUnsavedWork(unsaved) && !discardUnsaved) {
      throw new Error(
        `${copy.path} stays: it holds unsaved work, which only --discard-unsaved removes`,
      );
    }

    await removeWorktrees(copy.path, content);

    const check = await checkScratchCopy(copy);

    if (check.state === "unproven") {
      throw new Error(`${copy.path} stays: ${check.reason}`);
    }

    await rm(copy.path, { recursive: true, force: true });
  }

  await rm(resolveScratchRecord(directory, target.session, target.id));
}
