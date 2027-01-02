import { freeze } from "@auaust/toolkit/object";

import type { InstructionDefinition } from "#instructions/form";

export const instructionMaintenance = freeze({
  kind: "section",
  name: "instruction-maintenance",
  title: "Instruction maintenance",
  description: "Change agent instructions only toward behavior the user consented to, in one writer pass per body of work.",
  category: "workflow",
  default: true,
  body: { text: "sections/instruction-maintenance" },
} as const satisfies InstructionDefinition);
