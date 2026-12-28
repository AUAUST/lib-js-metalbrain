import { runGit } from "#metalbrain/git";
import { repositoryReader } from "#metalbrain/github";
import { listIssueCommits } from "#metalbrain/planning/issues/host/operations/listIssueCommits.ts";
import { readCommit } from "#metalbrain/planning/issues/host/operations/readCommit.ts";
import type { GitReader } from "#metalbrain/planning/issues/host/ports";
import type { Directory, File } from "#types";

async function isCheckout(root: Directory) {
  // @debt treats any fatal git error, such as a checkout git distrusts, as no checkout
  const directory = await runGit(root, ["rev-parse", "--git-dir"], {
    passing: [0, 128],
  });

  return directory !== "";
}

async function diffContent(root: Directory, file: File, content: string) {
  return runGit(root, ["diff", "--no-index", "--no-color", file, "-"], {
    input: content,
    passing: [0, 1],
  });
}

/**
 * Answers planning's Git reads with the `git` command, the current repository
 * being the one `origin` names.
 */
export const gitReader: GitReader = {
  ...repositoryReader,
  isCheckout,
  readCommit,
  listIssueCommits,
  diffContent,
};
