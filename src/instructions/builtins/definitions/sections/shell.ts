import { freeze } from "@auaust/toolkit/object";

import type { InstructionDefinition } from "#instructions/form";

export const shell = freeze({
  kind: "section",
  name: "shell",
  title: "Shell",
  description: "Write commands that work, and are accepted, the first time.",
  category: "workflow",
  default: true,
  body: { text: "sections/shell" },
} as const satisfies InstructionDefinition);
