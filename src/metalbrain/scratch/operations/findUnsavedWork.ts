import { join } from "node:path";

import { entries, fromEntries } from "@auaust/toolkit/object";

import { isWithin } from "#metalbrain/files";
import { resolveCommit, runGit, stampUncommittedFiles } from "#metalbrain/git";
import { findCheckout } from "#metalbrain/hooks";
import type { ScratchContent, UnsavedWork } from "#metalbrain/scratch/types";
import type { Directory } from "#types";

const redirectingVariables = ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"];

async function listCommits(
  root: Directory,
  args: readonly string[],
): Promise<readonly string[]> {
  const output = await runGit(root, args);

  return output.split("\n").filter((line) => line !== "");
}

async function listProjectCommits(
  project: Directory,
  root: Directory,
): Promise<ReadonlySet<string>> {
  const checkout = await findCheckout(project);

  return new Set(
    checkout === undefined || isWithin(root, checkout.root)
      ? []
      : await listCommits(checkout.root, [
          "rev-list",
          "--single-worktree",
          "--all",
        ]),
  );
}

/**
 * Finds the work the scratch copy at `root` holds and removing it would lose: its
 * uncommitted files, and its commits, stashes included, that neither a remote
 * nor the repository of `project` holds.
 *
 * @throws When git cannot read one of its repositories, or the environment
 * points git at another.
 */
export async function findUnsavedWork(
  root: Directory,
  { checkouts, repositories }: ScratchContent,
  project: Directory,
): Promise<UnsavedWork> {
  const redirecting = redirectingVariables.filter((name) => {
    return process.env[name] !== undefined;
  });

  if (redirecting.length > 0) {
    throw new Error(
      `${redirecting.join(", ")} points git at another repository than the copy's: unset it`,
    );
  }

  const files: Record<string, string> = {};
  const commits = new Set<string>();

  for (const repository of repositories) {
    const unpushed = await listCommits(repository, [
      "--git-dir",
      repository,
      "rev-list",
      "--all",
      "--not",
      "--remotes",
    ]);

    for (const commit of unpushed) {
      commits.add(commit);
    }
  }

  for (const { path, linked } of checkouts) {
    const stamps = await stampUncommittedFiles(path);

    Object.assign(
      files,
      fromEntries(
        entries(stamps).map(([file, stamp]) => {
          return [join(path, file), stamp];
        }),
      ),
    );

    if (!linked || (await resolveCommit(path, "HEAD")) === undefined) {
      continue;
    }

    const detached = await listCommits(path, [
      "rev-list",
      "HEAD",
      "--not",
      "--branches",
      "--tags",
      "--remotes",
    ]);

    for (const commit of detached) {
      commits.add(commit);
    }
  }

  const known = commits.size === 0
    ? new Set<string>()
    : await listProjectCommits(project, root);

  return {
    files,
    commits: [...commits].filter((commit) => !known.has(commit)),
  };
}
