export { gitDefinitionsFolder, listGitInstructions } from "#tools/git/agents";
export { findCheckout, resolveMainWorktree } from "#tools/git/worktrees";

// @barrel operations
export { listChangedLines } from "#tools/git/operations/listChangedLines.ts";
export { listChangedPaths } from "#tools/git/operations/listChangedPaths.ts";
export { listProjectFiles } from "#tools/git/operations/listProjectFiles.ts";
export { listUnsharedPaths } from "#tools/git/operations/listUnsharedPaths.ts";
export { resolveCommit } from "#tools/git/operations/resolveCommit.ts";
export { runGit } from "#tools/git/operations/runGit.ts";
export { stampUncommittedFiles } from "#tools/git/operations/stampUncommittedFiles.ts";
// @end

// @barrel utils
export { createIgnoreMatcher } from "#tools/git/utils/createIgnoreMatcher.ts";
export { normalizeInnerPath } from "#tools/git/utils/normalizeInnerPath.ts";
export { splitNul } from "#tools/git/utils/splitNul.ts";
// @end

// @barrel types
export type * from "#tools/git/types";
// @end
