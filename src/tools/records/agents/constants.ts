import { freeze } from "@auaust/toolkit/object";

import { metalbrainPackage, planningCondition } from "#instructions/constants";
import type { InstructionDefinition, InstructionDocument } from "#instructions";

const curationBody = freeze({
  text: "skills/curation",
  slots: {
    planning: planningCondition,
    dispatching: {
      kind: "read",
      need: "always",
      documents: [{ package: metalbrainPackage, document: "dispatching" }],
    },
  },
} as const satisfies InstructionDocument);

const depopBody = freeze({
  text: "skills/depop",
  slots: {
    "planning": planningCondition,
    "dispatching": {
      kind: "read",
      need: "always",
      documents: [{ package: metalbrainPackage, document: "dispatching" }],
    },
    "worktree-dispatch": {
      kind: "read",
      need: "always",
      documents: [
        { package: metalbrainPackage, document: "worktree-dispatch" },
      ],
    },
    "agent-limits": {
      kind: "fact",
      package: metalbrainPackage,
      name: "agent-limits",
      args: ["analyser", "debugger", "reviewer"],
    },
  },
} as const satisfies InstructionDocument);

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
    readers: {
      "skills/planning": "always",
    },
    body: {
      text: "rules/word-caps",
    },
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
      "skills/debugging": "always",
      "skills/implement": "always",
      "skills/reviewing": "always",
    },
    body: {
      text: "rules/debt",
    },
  },
  {
    kind: "skill",
    name: "curation",
    title: "Curation",
    description: "Turn the scratchpad, `@debt` markers, code clones and agent logs into backlog entries, filing the ready ones as issues where GitHub planning is on. Use when the user asks to triage the scratchpad, harvest debt markers or agent logs, or update, settle or file backlog entries.",
    category: "workflow",
    body: curationBody,
  },
  {
    kind: "skill",
    name: "depop",
    title: "Depop",
    description: "Work through a project's backlog for hours, without known steps, sorting it, then dispatching one group of entries after another to be fixed and reviewed, and report what the project gained and what waits on the user. Use only when the user invokes it.",
    category: "workflow",
    invocation: "explicit",
    body: depopBody,
  },
] as const satisfies readonly InstructionDefinition[]);
