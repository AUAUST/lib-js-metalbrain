import { freeze } from "@auaust/toolkit/object";

import type { InstructionDefinition } from "#instructions/form";

export const issues = freeze({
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
} as const satisfies InstructionDefinition);
