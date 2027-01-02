import { freeze } from "@auaust/toolkit/object";

import {
  consultDocument,
  placeDocument,
  whenPlanning,
  type InstructionDefinition,
} from "#instructions/form";

export const implement = freeze({
  kind: "skill",
  name: "implement",
  title: "Implementation",
  description: "Implement specified changes, designing the code that delivers the end state each specification states. Use only when the user invokes it or asks for a worker, or a skill you follow asks for one.",
  category: "workflow",
  invocation: "explicit",
  body: {
    text: "skills/implement",
    slots: {
      "planning": whenPlanning(),
      "request-analysis": consultDocument("request-analysis", "always"),
      "design": placeDocument("design"),
      "delivery": placeDocument("delivery"),
      "dispatched": placeDocument("dispatched"),
    },
  },
} as const satisfies InstructionDefinition);
