import { freeze } from "@auaust/toolkit/object";

import {
  analysisSlots,
  metalbrainPackage,
  placedDocuments,
} from "#instructions/constants";
import type {
  DocumentDefinition,
  InstructionDefinition,
  InstructionDocument,
} from "#instructions";

/**
 * Name of the generated planning sheet rule and of the filler rendering it.
 */
export const planningSheetRule = "planning-sheet";

const agentTools = freeze([
  "Bash",
  "Read",
  "Edit",
  "Write",
  "Skill",
  "ToolSearch",
] as const);

const planningBody = freeze({
  text: "skills/planning",
  slots: {
    "issue-tree": {
      kind: "read",
      need: "always",
      documents: [{ package: metalbrainPackage, document: "issue-tree" }],
    },
    ...analysisSlots,
    "design": placedDocuments.design,
    "main-session": {
      kind: "read",
      need: "sessions",
      documents: [
        {
          text: "skills/planning/main-session",
          slots: {
            dispatching: {
              kind: "read",
              need: "sessions",
              documents: [
                { package: metalbrainPackage, document: "dispatching" },
              ],
            },
          },
        },
      ],
    },
    "architecture-review": {
      kind: "read",
      need: "condition",
      documents: [
        { package: metalbrainPackage, document: "architecture-review" },
      ],
    },
    "dispatched": placedDocuments.dispatched,
  },
} as const satisfies InstructionDocument);

const walkingBody = freeze({
  text: "skills/walking",
  slots: {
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
    "stops": {
      kind: "read",
      need: "always",
      documents: [{ text: "skills/walking/stops" }],
    },
    "autonomous": {
      kind: "read",
      need: "condition",
      documents: [{ text: "skills/walking/autonomous" }],
    },
    "cross-repository": {
      kind: "read",
      need: "condition",
      documents: [
        {
          text: "skills/walking/cross-repository",
          slots: {
            "foreign-checkouts": {
              kind: "read",
              need: "condition",
              documents: [
                { package: metalbrainPackage, document: "foreign-checkouts" },
              ],
            },
          },
        },
      ],
    },
    "housekeeping": {
      kind: "read",
      need: "condition",
      documents: [{ package: metalbrainPackage, document: "housekeeping" }],
    },
    "agent-limits": {
      kind: "fact",
      package: metalbrainPackage,
      name: "agent-limits",
      args: ["worker", "debugger", "writer", "reviewer", "consultant"],
    },
  },
} as const satisfies InstructionDocument);

const consultantBody = freeze({
  text: "skills/consultant",
  slots: {
    "issue-tree": {
      kind: "read",
      need: "condition",
      documents: [{ package: metalbrainPackage, document: "issue-tree" }],
    },
    ...analysisSlots,
    "design": placedDocuments.design,
    "architecture-review": {
      kind: "read",
      need: "condition",
      documents: [
        { package: metalbrainPackage, document: "architecture-review" },
      ],
    },
    "dispatched": placedDocuments.dispatched,
  },
} as const satisfies InstructionDocument);

/**
 * The instruction entries of planning, which its host contributes to the
 * instruction registry, inactive while the project does not plan.
 */
export const planningInstructions = freeze([
  {
    kind: "rule",
    name: "github",
    title: "GitHub repositories",
    description: "Resolve the GitHub repository a `gh` command targets.",
    category: "workflow",
    default: true,
    body: { text: "rules/github" },
  },
  {
    kind: "rule",
    name: "issue-drafts",
    title: "Issue drafts",
    description: "Type, write and file GitHub issues through local drafts, within their sections' word caps.",
    category: "workflow",
    default: true,
    paths: [".ai/issues/**"],
    readers: {
      "rules/git": "condition",
      "rules/issues": "condition",
      "skills/curation": "condition",
      "skills/debugging": "condition",
      "skills/depop": "condition",
      "skills/planning": "always",
    },
    body: {
      text: "rules/issue-drafts",
      slots: {
        "word-caps": {
          kind: "fact",
          package: metalbrainPackage,
          name: "word-caps",
          args: ["compass", "context", "doneWhen"],
        },
        "backlog": {
          kind: "condition",
          test: { kind: "file", file: ".ai/backlog/index.yml" },
        },
      },
    },
  },
  {
    kind: "skill",
    name: "planning",
    title: "Planning",
    description: "Plan work as a tree of GitHub issues (a plan, ordered items, and segments grouping independent ones) without implementing it, as a rolling wave that makes ready the items whose foundation exists and leaves the rest to deepen once the work they build on lands. Use proactively in the main session when the user asks to plan, scope, break down or design work, or to create, restructure or review planned issues, so its questions reach the user directly.",
    category: "workflow",
    body: planningBody,
  },
  {
    kind: "skill",
    name: "walking",
    title: "Walking",
    description: "Walk a planned tree of GitHub issues in order, dispatching each leaf to a worker or debugger, then reviewing and committing it. Use only when the user asks to walk an issue tree.",
    category: "workflow",
    invocation: "explicit",
    body: walkingBody,
  },
  {
    kind: "skill",
    name: "consultant",
    title: "Consultant",
    description: "Settle, against a walked plan and its issues, the stops, deviations, plan findings and set-aside issues the walker sends, and edit the issues they change. Use only when the walker dispatches a consultant.",
    category: "workflow",
    invocation: "explicit",
    body: consultantBody,
  },
  {
    kind: "agent",
    name: "planner",
    category: "workflow",
    body: planningBody,
    description: "Planner subagent, never for direct requests. A planning session starts one to deepen the items tied to Model-section contracts.",
    effort: "medium",
    thoroughness: "standard",
    runtimes: {
      claude: {
        model: "opus",
        tools: agentTools,
      },
    },
  },
  {
    kind: "agent",
    name: "consultant",
    category: "workflow",
    body: consultantBody,
    description: "Consultant subagent, never for direct requests. The walker starts it on first need and resumes it to settle what the walk raises against the plan and edit the issues it changes.",
    effort: "medium",
    thoroughness: "standard",
    ceiling: 100_000,
    runtimes: {
      claude: {
        model: "opus",
        tools: agentTools,
      },
    },
  },
] as const satisfies readonly InstructionDefinition[]);

/**
 * The shared texts planning publishes.
 */
export const planningDocuments: readonly DocumentDefinition[] = freeze([
  {
    kind: "document",
    name: "issue-tree",
    text: "shared/issue-tree",
  },
]);
