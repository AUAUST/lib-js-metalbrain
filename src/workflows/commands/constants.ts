import { freeze } from "@auaust/toolkit/object";

import { claudeRuntime } from "#harnesses/claude/constants";
import { statsDirectory } from "#hooks/constants";
import { handoffsDirectory, reportsDirectory } from "#instructions/constants";
import { gitDirectory } from "#tools/git/constants";
import { issueDraftsDirectory } from "#tools/planning/reads/constants";
import { scratchpadFile } from "#tools/records/backlog/constants";
import type { HookRoots } from "#runtimes";

/**
 * The files metalbrain keeps local to a checkout.
 */
export const ownLocalFiles = freeze([
  issueDraftsDirectory,
  handoffsDirectory,
  reportsDirectory,
] as const);

/**
 * The names and aliases of metalbrain's commands that are no log's, which a test
 * holds to those it declares.
 */
export const commandNames = freeze([
  "agents",
  "close",
  "debt",
  "github",
  "guide",
  "help",
  "hook",
  "move",
  "planning",
  "read",
  "scratch",
  "search",
  "show",
  "sync",
] as const);

/**
 * What metalbrain keeps beside its logs where they are kept, which a test holds
 * to the files it lists.
 */
export const ownPaths = freeze([
  ...ownLocalFiles,
  statsDirectory,
  scratchpadFile,
] as const);

/**
 * Markers where a hook command, run from any directory, finds the project root.
 */
export const hookRoots: HookRoots = freeze({
  repository: gitDirectory,
  workspace: "pnpm-workspace.yaml",
});

/**
 * The file pnpm writes at the root of each project it installs.
 */
export const pnpmLockFile = "pnpm-lock.yaml";

/**
 * What an install writes outside the project on macOS: pnpm's package store and
 * its lock directory, named by the user ID of a Mac's first account, as Claude
 * Code ignores a pattern there. The store of pnpm's own versions stays out:
 * writing it replaces the pnpm run outside a sandbox.
 */
export const pnpmStorePaths = freeze([
  "~/Library/pnpm/store",
  "/private/tmp/pnpm-store-operation-locks-501",
] as const);

/**
 * Name `@extension` blocks know metalbrain by.
 */
export const metalbrainFeature = "@auaust/metalbrain";

/**
 * Name `@extension` blocks know metalbrain's Claude Code runtime by.
 */
export const claudeFeature = "@auaust/metalbrain/claude";

/**
 * Name `@extension` blocks know planning by, while `github.planning` is on.
 */
export const planningFeature = "@auaust/metalbrain/planning";

/**
 * Name of what metalbrain's records contribute.
 */
export const recordsFeature = "@auaust/metalbrain/records";

/**
 * Name of what metalbrain's Git tooling contributes.
 */
export const gitFeature = "@auaust/metalbrain/git";

/**
 * Name `extensions` choose the sites of metalbrain's GitHub tooling by.
 */
export const githubFeature = "@auaust/metalbrain/github";

/**
 * The agents metalbrain has a runtime for, each with its name and the variables
 * its client sets, for a host to read before any project's config.
 */
export const ownAgents = freeze([claudeRuntime] as const);

/**
 * The parts of the agent files metalbrain's sync writes, in the order it does.
 */
export const agentFileParts = freeze([
  "generated-rules",
  "instructions",
  "references",
  "settings",
] as const);

/**
 * The checks metalbrain's sync runs on the agent files, in the order it does.
 */
export const agentFileChecks = freeze([
  "records",
  "table-cells",
  "fragment-files",
  "citations",
  "readings",
  "word-caps",
] as const);

/**
 * What metalbrain's sync reports without failing, in the order it does.
 */
export const agentFileReports = freeze([
  "findings",
  "integration",
  "missing-rules",
  "missing-compass",
] as const);

/**
 * Command installing a default agent rule, given its name.
 */
export const addRuleCommand = "pnpm metalbrain agents rules add";
