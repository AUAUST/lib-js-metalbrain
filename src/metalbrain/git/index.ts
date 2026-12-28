export { findCheckout, resolveMainWorktree } from "#metalbrain/git/worktrees";

// @barrel operations
export { listChangedLines } from "#metalbrain/git/operations/listChangedLines.ts";
export { listChangedPaths } from "#metalbrain/git/operations/listChangedPaths.ts";
export { listUnsharedPaths } from "#metalbrain/git/operations/listUnsharedPaths.ts";
export { resolveCommit } from "#metalbrain/git/operations/resolveCommit.ts";
export { runGit } from "#metalbrain/git/operations/runGit.ts";
export { stampUncommittedFiles } from "#metalbrain/git/operations/stampUncommittedFiles.ts";
// @end

// @barrel utils
export { createIgnoreMatcher } from "#metalbrain/git/utils/createIgnoreMatcher.ts";
export { normalizeInnerPath } from "#metalbrain/git/utils/normalizeInnerPath.ts";
// @end

// @barrel types
export type * from "#metalbrain/git/types";
// @end
