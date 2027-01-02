import { freeze } from "@auaust/toolkit/object";

import { metalbrainPackage } from "#instructions/constants";
import type { InstructionDefinition } from "#instructions";

export const git = freeze({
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
} as const satisfies InstructionDefinition);
