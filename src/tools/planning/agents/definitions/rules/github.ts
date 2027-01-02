import { freeze } from "@auaust/toolkit/object";

import type { InstructionDefinition } from "#instructions";

export const github = freeze({
  kind: "rule",
  name: "github",
  title: "GitHub repositories",
  description: "Resolve the GitHub repository a `gh` command targets.",
  category: "workflow",
  default: true,
  body: { text: "rules/github" },
} as const satisfies InstructionDefinition);
