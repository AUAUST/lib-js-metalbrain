import { freeze } from "@auaust/toolkit/object";

import type { InstructionDefinition } from "#instructions/form";

export const definitions = freeze({
  kind: "section",
  name: "definitions",
  title: "Definitions",
  description: "The one meaning of each term the instructions give a special meaning.",
  category: "workflow",
  default: true,
  body: { text: "sections/definitions" },
} as const satisfies InstructionDefinition);
