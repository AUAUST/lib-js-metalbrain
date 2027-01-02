import { freeze } from "@auaust/toolkit/object";

import type { InstructionDefinition } from "#instructions";

export const backlog = freeze({
  kind: "rule",
  name: "backlog",
  title: "Backlog",
  description: "Maintain the shared backlog.",
  category: "workflow",
  paths: [".ai/backlog/*.yml"],
  body: { text: "rules/backlog" },
} as const satisfies InstructionDefinition);
