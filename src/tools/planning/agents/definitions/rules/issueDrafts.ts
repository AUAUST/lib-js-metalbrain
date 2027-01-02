import { freeze } from "@auaust/toolkit/object";

import { metalbrainPackage } from "#instructions/constants";
import type { InstructionDefinition } from "#instructions";

export const issueDrafts = freeze({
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
} as const satisfies InstructionDefinition);
