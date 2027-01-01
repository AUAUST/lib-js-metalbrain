import { freeze } from "@auaust/toolkit/object";

import type { DocumentDefinition, InstructionEntry } from "#instructions";

/**
 * The instruction entries of Git.
 */
export const gitInstructions = freeze([
  {
    kind: "rule",
    name: "git",
    category: "workflow",
    default: true,
    readings: {
      "rules/issue-drafts": "condition",
    },
  },
  {
    kind: "rule",
    name: "attribution",
    category: "workflow",
  },
  {
    kind: "rule",
    name: "no-attribution",
    category: "workflow",
  },
] as const satisfies readonly InstructionEntry[]);

/**
 * The shared texts Git publishes.
 */
export const gitDocuments: readonly DocumentDefinition[] = freeze([
  {
    kind: "document",
    name: "foreign-checkouts",
    text: "shared/foreign-checkouts",
  },
  {
    kind: "document",
    name: "worktree-dispatch",
    text: "shared/worktree-dispatch",
  },
]);
