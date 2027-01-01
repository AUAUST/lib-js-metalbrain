import { freeze } from "@auaust/toolkit/object";

import { metalbrainPackage } from "#instructions/constants";
import type { InstructionDefinition, InstructionEntry } from "#instructions";

/**
 * The instruction entries of the backlog, the agent logs and debt markers.
 */
export const recordInstructions = freeze([
  {
    kind: "section",
    name: "backlog",
    title: "Backlog",
    description: "Record work deferred beyond the current task.",
    category: "workflow",
    body: { text: "sections/backlog" },
  },
  {
    kind: "rule",
    name: "word-caps",
    title: "Word caps",
    description: "Keep backlog entries and capped issue sections within their word caps.",
    category: "workflow",
    default: true,
    paths: [".ai/issues/**", ".ai/backlog/**"],
    body: { text: "rules/word-caps" },
  },
  {
    kind: "rule",
    name: "backlog",
    title: "Backlog",
    description: "Maintain the shared backlog.",
    category: "workflow",
    paths: [".ai/backlog/*.yml"],
    body: { text: "rules/backlog" },
  },
  {
    kind: "rule",
    name: "agent-records",
    title: "Agent records",
    description: "Record friction, instruction lapses, discarded solutions, missing capabilities and debt so recurring ones surface.",
    category: "workflow",
    default: true,
    body: { text: "rules/agent-records" },
  },
  {
    kind: "rule",
    name: "debt",
    title: "Debt markers",
    description: "Tell debt from bugs and provisional choices in code, and mark it.",
    category: "workflow",
    default: true,
    paths: [
      {
        kind: "fact",
        package: metalbrainPackage,
        name: "code-files",
      },
    ],
    readers: {
      "rules/agent-records": "condition",
    },
    body: {
      text: "rules/debt",
    },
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
] as const satisfies readonly (InstructionDefinition | InstructionEntry)[]);
