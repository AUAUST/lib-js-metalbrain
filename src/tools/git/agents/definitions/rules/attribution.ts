import { freeze } from "@auaust/toolkit/object";

import type { InstructionDefinition } from "#instructions";

export const attribution = freeze({
  kind: "rule",
  name: "attribution",
  title: "Attribution",
  description: "Attribute commits and pull requests to the agent.",
  category: "workflow",
  body: { text: "rules/attribution" },
} as const satisfies InstructionDefinition);
