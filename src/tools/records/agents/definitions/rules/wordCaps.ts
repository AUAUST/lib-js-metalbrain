import { freeze } from "@auaust/toolkit/object";

import type { InstructionDefinition } from "#instructions";

export const wordCaps = freeze({
  kind: "rule",
  name: "word-caps",
  title: "Word caps",
  description: "Keep backlog entries and capped issue sections within their word caps.",
  category: "workflow",
  default: true,
  paths: [".ai/issues/**", ".ai/backlog/**"],
  readers: { "skills/planning": "always" },
  body: { text: "rules/word-caps" },
} as const satisfies InstructionDefinition);
