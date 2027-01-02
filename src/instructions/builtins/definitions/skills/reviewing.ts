import { freeze } from "@auaust/toolkit/object";

import {
  consultDocument,
  placeDocument,
  type InstructionDefinition,
} from "#instructions/form";

export const reviewing = freeze({
  kind: "skill",
  name: "reviewing",
  title: "Reviewing",
  description: "Review the files a commit range changed as they stand now, starting from the full gate, seeking defects, then cleanup, then simplification, and fix the findings. Use only when a skill you follow or the user asks for a reviewer.",
  formerNames: ["merging"],
  category: "workflow",
  invocation: "explicit",
  body: {
    text: "skills/reviewing",
    slots: {
      review: consultDocument("review", "always"),
      design: placeDocument("design"),
      dispatched: placeDocument("dispatched"),
    },
  },
} as const satisfies InstructionDefinition);
