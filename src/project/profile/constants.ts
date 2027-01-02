import { freeze } from "@auaust/toolkit/object";

import type { FactDeclaration } from "#project/profile/types";

/**
 * Kinds of agent-written text with a word cap.
 */
export const wordCapKinds = freeze([
  "compass",
  "context",
  "doneWhen",
  "comment",
  "backlogEntry",
  "logEntry",
] as const);

/**
 * Ways a word cap overrun is reported.
 */
export const wordCapModes = freeze(["warn", "deny"] as const);

/**
 * Word cap mode when the config sets none.
 */
export const defaultWordCapMode = "warn" as const;

/**
 * Word cap of each kind of agent-written text when the config sets none.
 */
export const defaultWordCaps = freeze({
  compass: 110,
  context: 120,
  doneWhen: 110,
  comment: 150,
  backlogEntry: 100,
  logEntry: 60,
} as const);

/**
 * Characters of a shell command's output past which agents are asked to bound
 * it, when the config sets no limit.
 */
export const defaultOutputLimit = 10_000;

/**
 * Globs of a project's code when nothing states them: every file.
 */
export const defaultCodeFiles = freeze(["**/*"] as const);

/**
 * The facts metalbrain resolves for the instructions of any package, by the name
 * a definition gives them.
 */
export const metalbrainFacts = freeze({
  "compass": {
    holds: "text",
    isOptional: true,
  },
  "compass-option": {
    holds: "text",
  },
  "sync-command": {
    holds: "text",
  },
  "owners": {
    holds: "texts",
    isOptional: true,
  },
  "guides": {
    holds: "texts",
    isOptional: true,
  },
  "declared-logs": {
    holds: "texts",
    isOptional: true,
  },
  "word-caps": {
    holds: "text",
    args: wordCapKinds,
  },
  "agent-limits": {
    holds: "text",
    args: "agents",
    isOptional: true,
  },
  "code-files": {
    holds: "globs",
  },
} as const satisfies Readonly<Record<string, FactDeclaration>>);
