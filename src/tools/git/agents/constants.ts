import { freeze } from "@auaust/toolkit/object";

import { metalbrainPackage } from "#instructions/constants";
import type { DocumentDefinition, InstructionDefinition } from "#instructions";

/**
 * The instruction entries of Git.
 */
export const gitInstructions = freeze([
  {
    kind: "rule",
    name: "git",
    title: "Git and GitHub",
    description: "Commit, write commit messages and write to GitHub.",
    category: "workflow",
    default: true,
    body: {
      text: "rules/git",
      slots: {
        backlog: {
          kind: "condition",
          test: { kind: "file", file: ".ai/backlog/index.yml" },
        },
        owners: {
          kind: "fact",
          package: metalbrainPackage,
          name: "owners",
          join: "or",
        },
        planning: {
          kind: "condition",
          test: {
            kind: "extension",
            package: metalbrainPackage,
            name: "@auaust/metalbrain/planning",
          },
        },
      },
    },
  },
  {
    kind: "rule",
    name: "attribution",
    title: "Attribution",
    description: "Attribute commits and pull requests to the agent.",
    category: "workflow",
    body: { text: "rules/attribution" },
  },
  {
    kind: "rule",
    name: "no-attribution",
    title: "No attribution",
    description: "Leave attribution out of commits and pull requests.",
    category: "workflow",
    body: { text: "rules/no-attribution" },
  },
] as const satisfies readonly InstructionDefinition[]);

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
