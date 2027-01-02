import { freeze } from "@auaust/toolkit/object";

import {
  consultDocument,
  placeDocument,
  whenPlanning,
  type InstructionDefinition,
} from "#instructions/form";

export const debugging = freeze({
  kind: "skill",
  name: "debugging",
  title: "Debugging",
  description: "Investigate a problem, fix it at its root when the fix is contained, and otherwise write the fix up as an issue or backlog entry. Use only when a skill you follow or the user asks for a debugger.",
  category: "workflow",
  invocation: "explicit",
  body: {
    text: "skills/debugging",
    slots: {
      "analysis": consultDocument("analysis", "always"),
      "request-analysis": consultDocument("request-analysis", "always"),
      "design": placeDocument("design"),
      "planning": whenPlanning(),
      "main-session": consultDocument(
        {
          text: "skills/debugging/main-session",
          slots: { dispatching: consultDocument("dispatching", "condition") },
        },
        "sessions",
      ),
      "runs": consultDocument({ text: "skills/debugging/runs" }, "condition"),
      "delivery": placeDocument("delivery"),
      "dispatched": placeDocument("dispatched"),
    },
  },
} as const satisfies InstructionDefinition);
