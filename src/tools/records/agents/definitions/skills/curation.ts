import { freeze } from "@auaust/toolkit/object";

import {
  consultDocument,
  whenPlanning,
  type InstructionDefinition,
} from "#instructions";

export const curation = freeze({
  kind: "skill",
  name: "curation",
  title: "Curation",
  description: "Turn the scratchpad, `@debt` markers, code clones and agent logs into backlog entries, filing the ready ones as issues where GitHub planning is on. Use when the user asks to triage the scratchpad, harvest debt markers or agent logs, or update, settle or file backlog entries.",
  category: "workflow",
  body: {
    text: "skills/curation",
    slots: {
      planning: whenPlanning(),
      dispatching: consultDocument("dispatching", "always"),
    },
  },
} as const satisfies InstructionDefinition);
