import { freeze } from "@auaust/toolkit/object";

import type { InstructionDefinition } from "#instructions/form";

export const precedence = freeze({
  kind: "section",
  name: "precedence",
  title: "Precedence and conflicts",
  description: "Weigh what binds by its basis, and resolve conflicting instructions.",
  category: "workflow",
  default: true,
  body: { text: "sections/precedence" },
} as const satisfies InstructionDefinition);
