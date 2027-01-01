import { freeze } from "@auaust/toolkit/object";

import {
  analysisSlots,
  metalbrainPackage,
  placedDocuments,
  planningCondition,
} from "#instructions/constants";
import type {
  InstructionDefinition,
  InstructionDocument,
} from "#instructions/form";

const shapeBody = freeze({
  text: "skills/shape",
  slots: {
    ...analysisSlots,
    "design": placedDocuments.design,
    "planning": planningCondition,
    "architecture-review": {
      kind: "read",
      need: "condition",
      documents: [
        { package: metalbrainPackage, document: "architecture-review" },
      ],
    },
    "dispatching": {
      kind: "read",
      need: "condition",
      documents: [{ package: metalbrainPackage, document: "dispatching" }],
    },
    "foreign-checkouts": {
      kind: "read",
      need: "condition",
      documents: [
        { package: metalbrainPackage, document: "foreign-checkouts" },
      ],
    },
    "review": {
      kind: "read",
      need: "condition",
      documents: [{ package: metalbrainPackage, document: "review" }],
    },
    "worktree-dispatch": {
      kind: "read",
      need: "condition",
      documents: [
        { package: metalbrainPackage, document: "worktree-dispatch" },
      ],
    },
    "drafting": {
      kind: "read",
      need: "condition",
      documents: [
        {
          text: "skills/shape/drafting",
          slots: {
            housekeeping: {
              kind: "read",
              need: "condition",
              documents: [
                { package: metalbrainPackage, document: "housekeeping" },
              ],
            },
          },
        },
      ],
    },
    "planning-file": {
      kind: "read",
      need: "condition",
      documents: [{ text: "skills/shape/planning" }],
    },
    "walk-review": {
      kind: "read",
      need: "condition",
      documents: [{ text: "skills/shape/walk-review" }],
    },
    "agent-limits": {
      kind: "fact",
      package: metalbrainPackage,
      name: "agent-limits",
      args: ["worker", "debugger", "writer", "analyser", "gatherer"],
    },
  },
} as const satisfies InstructionDocument);

export const gatheringBody = freeze({
  text: "skills/gathering",
  slots: {
    dispatched: placedDocuments.dispatched,
  },
} as const satisfies InstructionDocument);

export const analysisBody = freeze({
  text: "skills/analysis",
  slots: {
    ...analysisSlots,
    design: placedDocuments.design,
    dispatching: {
      kind: "read",
      need: "condition",
      documents: [{ package: metalbrainPackage, document: "dispatching" }],
    },
    dispatched: placedDocuments.dispatched,
  },
} as const satisfies InstructionDocument);

export const debuggingBody = freeze({
  text: "skills/debugging",
  slots: {
    ...analysisSlots,
    "design": placedDocuments.design,
    "planning": planningCondition,
    "main-session": {
      kind: "read",
      need: "sessions",
      documents: [
        {
          text: "skills/debugging/main-session",
          slots: {
            dispatching: {
              kind: "read",
              need: "condition",
              documents: [
                { package: metalbrainPackage, document: "dispatching" },
              ],
            },
          },
        },
      ],
    },
    "runs": {
      kind: "read",
      need: "condition",
      documents: [{ text: "skills/debugging/runs" }],
    },
    "delivery": placedDocuments.delivery,
    "dispatched": placedDocuments.dispatched,
  },
} as const satisfies InstructionDocument);

export const implementBody = freeze({
  text: "skills/implement",
  slots: {
    "planning": planningCondition,
    "request-analysis": {
      kind: "read",
      need: "always",
      documents: [{ package: metalbrainPackage, document: "request-analysis" }],
    },
    "design": placedDocuments.design,
    "delivery": placedDocuments.delivery,
    "dispatched": placedDocuments.dispatched,
  },
} as const satisfies InstructionDocument);

export const instructionWritingBody = freeze({
  text: "skills/instruction-writing",
  slots: {
    ...analysisSlots,
    "drafting": {
      kind: "read",
      need: "always",
      documents: [{ text: "skills/instruction-writing/drafting" }],
    },
    "model-facts": {
      kind: "read",
      need: "always",
      documents: [{ text: "skills/instruction-writing/model-facts" }],
    },
    "audit": {
      kind: "read",
      need: "condition",
      documents: [{ text: "skills/instruction-writing/audit" }],
    },
    "dispatched": placedDocuments.dispatched,
  },
} as const satisfies InstructionDocument);

export const reviewingBody = freeze({
  text: "skills/reviewing",
  slots: {
    review: {
      kind: "read",
      need: "always",
      documents: [{ package: metalbrainPackage, document: "review" }],
    },
    design: placedDocuments.design,
    dispatched: placedDocuments.dispatched,
  },
} as const satisfies InstructionDocument);

export const builtInSkills = freeze([
  {
    kind: "skill",
    name: "shape",
    title: "Shape",
    description: "Shape, with the user, an idea whose definition or approach is not yet clear; settle its requirements while agents investigate and implement in the background, until it is implemented, planned, recorded in the backlog or dropped. Use only when the user invokes it.",
    category: "workflow",
    invocation: "explicit",
    body: shapeBody,
  },
  {
    kind: "skill",
    name: "gathering",
    title: "Gathering",
    description: "Locate strings and files and run searches scoped to some domains, files or the web, read-only, reporting what it finds. Use only when a skill you follow or the user asks for a gatherer.",
    category: "workflow",
    invocation: "explicit",
    body: gatheringBody,
  },
  {
    kind: "skill",
    name: "analysis",
    title: "Analysis",
    description: "Examine any material for contradictions, gaps, costs and dependencies, to understand a problem, weigh options or settle a design, and deliver the outcome the request needs. Use only when a skill you follow or the user asks for an analyser; never for implementing a decided change, for reviewing a diff or pull request for bugs, or for reviewing planned issues.",
    category: "workflow",
    invocation: "explicit",
    body: analysisBody,
  },
  {
    kind: "skill",
    name: "debugging",
    title: "Debugging",
    description: "Investigate a problem, fix it at its root when the fix is contained, and otherwise write the fix up as an issue or backlog entry. Use only when a skill you follow or the user asks for a debugger.",
    category: "workflow",
    invocation: "explicit",
    body: debuggingBody,
  },
  {
    kind: "skill",
    name: "implement",
    title: "Implementation",
    description: "Implement specified changes, designing the code that delivers the end state each specification states. Use only when the user invokes it or asks for a worker, or a skill you follow asks for one.",
    category: "workflow",
    invocation: "explicit",
    body: implementBody,
  },
  {
    kind: "skill",
    name: "instruction-writing",
    title: "Instruction writing",
    description: "Turn a request about agent instructions, in whatever form it arrives, into the instructions it implies, grounded in current model guidance, and read them as each target agent would before reporting; or audit instructions for conflicts, gaps and misplaced rules without changing them. Use for every change to instructions that determine agent behavior, and for audits of them.",
    category: "workflow",
    body: instructionWritingBody,
  },
  {
    kind: "skill",
    name: "reviewing",
    title: "Reviewing",
    description: "Review the files a commit range changed as they stand now, starting from the full gate, seeking defects, then cleanup, then simplification, and fix the findings. Use only when a skill you follow or the user asks for a reviewer.",
    formerNames: ["merging"],
    category: "workflow",
    invocation: "explicit",
    body: reviewingBody,
  },
] as const satisfies readonly InstructionDefinition[]);
