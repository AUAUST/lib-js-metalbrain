import { freeze } from "@auaust/toolkit/object";

import { builtInAgents } from "#instructions/builtins/agents/constants";
import { builtInSkills } from "#instructions/builtins/skills/constants";
import { metalbrainPackage } from "#instructions/constants";
import type { InstructionDefinition } from "#instructions/form";
import type { InstructionEntry } from "#instructions/ports";

export const builtInInstructions = freeze([
  {
    kind: "section",
    name: "compass",
    title: "Compass",
    description: "What the project does, from `agents.compass`, and how every piece of work's Compass composes from it.",
    category: "workflow",
    default: true,
    body: {
      text: "sections/compass",
      slots: {
        "compass": {
          kind: "fact",
          package: metalbrainPackage,
          name: "compass",
        },
        "compass-option": {
          kind: "fact",
          package: metalbrainPackage,
          name: "compass-option",
        },
        "sync-command": {
          kind: "fact",
          package: metalbrainPackage,
          name: "sync-command",
        },
      },
    },
  },
  {
    kind: "section",
    name: "definitions",
    title: "Definitions",
    description: "The one meaning of each term the instructions give a special meaning.",
    category: "workflow",
    default: true,
    body: { text: "sections/definitions" },
  },
  {
    kind: "section",
    name: "instruction-maintenance",
    title: "Instruction maintenance",
    description: "Change agent instructions only toward behavior the user consented to, in one writer pass per body of work.",
    category: "workflow",
    default: true,
    body: { text: "sections/instruction-maintenance" },
  },
  {
    kind: "section",
    name: "writing",
    title: "Writing",
    description: "Write every text densely, once, in the structure its content has.",
    category: "workflow",
    default: true,
    body: {
      text: "sections/writing",
      slots: {
        handoffs: {
          kind: "read",
          need: "condition",
          documents: [{ package: metalbrainPackage, document: "handoffs" }],
        },
      },
    },
  },
  {
    kind: "section",
    name: "precedence",
    title: "Precedence and conflicts",
    description: "Weigh what binds by its basis, and resolve conflicting instructions.",
    category: "workflow",
    default: true,
    body: { text: "sections/precedence" },
  },
  {
    kind: "section",
    name: "analysis",
    title: "Analysis",
    description: "Thoroughness levels, prior art, formats, dependency choices and the main session's analysis method.",
    category: "workflow",
    default: true,
    body: {
      text: "sections/analysis",
      slots: {
        "request-analysis": {
          kind: "read",
          need: "sessions",
          documents: [
            { package: metalbrainPackage, document: "request-analysis" },
          ],
        },
        "analysis-skill": {
          kind: "condition",
          test: { kind: "file", file: ".claude/skills/analysis/analysis.md" },
        },
        "shape-skill": {
          kind: "condition",
          test: { kind: "file", file: ".claude/skills/shape/dispatching.md" },
        },
      },
    },
  },
  {
    kind: "section",
    name: "decision-protocol",
    title: "Decision protocol",
    description: "Settle the choices your picture lets you weigh, and raise the rest.",
    category: "workflow",
    default: true,
    body: { text: "sections/decision-protocol" },
  },
  {
    kind: "section",
    name: "shell",
    title: "Shell",
    description: "Write commands that work, and are accepted, the first time.",
    category: "workflow",
    default: true,
    body: { text: "sections/shell" },
  },
  {
    kind: "section",
    name: "implementation",
    title: "Implementation",
    description: "Implement changes with clear ownership and boundaries.",
    category: "workflow",
    default: true,
    body: {
      text: "sections/implementation",
      slots: {
        guides: {
          kind: "fact",
          package: metalbrainPackage,
          name: "guides",
        },
      },
    },
  },
  {
    kind: "rule",
    name: "issues",
    title: "Issues",
    description: "Decide what to apply and what to record, and in what shape findings reach their reader.",
    category: "workflow",
    default: true,
    paths: [".ai/issues/**"],
    readers: {
      "skills/analysis": "condition",
      "skills/consultant": "condition",
      "skills/curation": "always",
      "skills/debugging": "always",
      "skills/planning": "always",
      "skills/shape": "condition",
    },
    body: {
      text: "rules/issues",
      slots: {
        "issue-drafts": {
          kind: "condition",
          test: { kind: "file", file: ".claude/rules/issue-drafts.md" },
        },
      },
    },
  },
  {
    kind: "rule",
    name: "tests",
    title: "Tests",
    description: "Write tests that share their setup and assert behavior no run-to-run variation decides.",
    category: "coding-style",
    default: true,
    // @debt fixed globs follow the tests environment's default `dirs` and `suffix`, missing a project configuring others; deriving them from the tests config needs facts-based rule paths
    paths: ["tests/**", "**/*.test.*"],
    body: { text: "rules/tests" },
  },
  ...builtInSkills,
  ...builtInAgents,
] as const satisfies readonly InstructionDefinition[]);

/**
 * The built-in instructions a release offered and later ones removed on purpose,
 * planning's and documents included; one renamed states `formerNames` instead.
 */
export const removedInstructions: readonly {
  readonly kind: InstructionEntry["kind"] | "document";
  readonly name: string;
}[] = freeze([]);
