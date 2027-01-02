import { freeze } from "@auaust/toolkit/object";

import type { InstructionDefinition } from "#instructions/form";

export const decisionProtocol = freeze({
  kind: "section",
  name: "decision-protocol",
  title: "Decision protocol",
  description: "Settle the choices your picture lets you weigh, and raise the rest.",
  category: "workflow",
  default: true,
  body: { text: "sections/decision-protocol" },
} as const satisfies InstructionDefinition);
