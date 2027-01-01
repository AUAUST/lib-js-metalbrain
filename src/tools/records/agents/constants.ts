import { freeze } from "@auaust/toolkit/object";

import type { InstructionEntry } from "#instructions";

/**
 * The instruction entries of the backlog, the agent logs and debt markers.
 */
export const recordInstructions = freeze([
  {
    kind: "section",
    name: "backlog",
    category: "workflow",
  },
  {
    kind: "rule",
    name: "word-caps",
    category: "workflow",
    default: true,
    paths: [".ai/issues/**", ".ai/backlog/**"],
  },
  {
    kind: "rule",
    name: "backlog",
    category: "workflow",
    paths: [".ai/backlog/*.yml"],
  },
  {
    kind: "rule",
    name: "agent-records",
    category: "workflow",
    default: true,
    readings: {
      "rules/debt": "condition",
    },
  },
  {
    kind: "rule",
    name: "debt",
    category: "workflow",
    default: true,
    paths: ({ codeFiles }) => codeFiles,
  },
  {
    kind: "skill",
    name: "curation",
    category: "workflow",
    readings: {
      "rules/issues": "always",
      "shared/dispatching": "always",
      "rules/issue-drafts": "condition",
    },
  },
  {
    kind: "skill",
    name: "depop",
    category: "workflow",
    invocation: "explicit",
    readings: {
      "shared/dispatching": "always",
      "shared/worktree-dispatch": "always",
      "rules/issue-drafts": "condition",
    },
  },
] as const satisfies readonly InstructionEntry[]);
