export { findCheckout, resolveMainWorktree } from "#tools/git/worktrees";

// @barrel operations
export { listChangedLines } from "#tools/git/operations/listChangedLines.ts";
export { listChangedPaths } from "#tools/git/operations/listChangedPaths.ts";
export { listUnsharedPaths } from "#tools/git/operations/listUnsharedPaths.ts";
export { resolveCommit } from "#tools/git/operations/resolveCommit.ts";
export { runGit } from "#tools/git/operations/runGit.ts";
export { stampUncommittedFiles } from "#tools/git/operations/stampUncommittedFiles.ts";
// @end

// @barrel utils
export { createIgnoreMatcher } from "#tools/git/utils/createIgnoreMatcher.ts";
export { normalizeInnerPath } from "#tools/git/utils/normalizeInnerPath.ts";
// @end

// @barrel types
export type * from "#tools/git/types";
// @end
