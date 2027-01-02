import { freeze } from "@auaust/toolkit/object";

import {
  consultDocument,
  type InstructionDefinition,
} from "#instructions/form";

export const writing = freeze({
  kind: "section",
  name: "writing",
  title: "Writing",
  description: "Write every text densely, once, in the structure its content has.",
  category: "workflow",
  default: true,
  body: {
    text: "sections/writing",
    slots: { handoffs: consultDocument("handoffs", "condition") },
  },
} as const satisfies InstructionDefinition);
