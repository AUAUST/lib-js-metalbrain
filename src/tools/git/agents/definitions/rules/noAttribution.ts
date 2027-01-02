import { freeze } from "@auaust/toolkit/object";

import type { InstructionDefinition } from "#instructions";

export const noAttribution = freeze({
  kind: "rule",
  name: "no-attribution",
  title: "No attribution",
  description: "Leave attribution out of commits and pull requests.",
  category: "workflow",
  body: { text: "rules/no-attribution" },
} as const satisfies InstructionDefinition);
