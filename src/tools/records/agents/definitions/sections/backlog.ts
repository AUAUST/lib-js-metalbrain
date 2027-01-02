import { freeze } from "@auaust/toolkit/object";

import type { InstructionDefinition } from "#instructions";

export const backlog = freeze({
  kind: "section",
  name: "backlog",
  title: "Backlog",
  description: "Record work deferred beyond the current task.",
  category: "workflow",
  body: { text: "sections/backlog" },
} as const satisfies InstructionDefinition);
