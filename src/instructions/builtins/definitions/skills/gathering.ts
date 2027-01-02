import { freeze } from "@auaust/toolkit/object";

import { placeDocument, type InstructionDefinition } from "#instructions/form";

export const gathering = freeze({
  kind: "skill",
  name: "gathering",
  title: "Gathering",
  description: "Locate strings and files and run searches scoped to some domains, files or the web, read-only, reporting what it finds. Use only when a skill you follow or the user asks for a gatherer.",
  category: "workflow",
  invocation: "explicit",
  body: {
    text: "skills/gathering",
    slots: { dispatched: placeDocument("dispatched") },
  },
} as const satisfies InstructionDefinition);
