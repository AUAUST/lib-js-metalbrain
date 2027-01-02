import { freeze } from "@auaust/toolkit/object";

import {
  consultDocument,
  placeDocument,
  type InstructionDefinition,
} from "#instructions";

export const consultant = freeze({
  kind: "skill",
  name: "consultant",
  title: "Consultant",
  description: "Settle, against a walked plan and its issues, the stops, deviations, plan findings and set-aside issues the walker sends, and edit the issues they change. Use only when the walker dispatches a consultant.",
  category: "workflow",
  invocation: "explicit",
  body: {
    text: "skills/consultant",
    slots: {
      "issue-tree": consultDocument("issue-tree", "condition"),
      "analysis": consultDocument("analysis", "always"),
      "request-analysis": consultDocument("request-analysis", "always"),
      "design": placeDocument("design"),
      "architecture-review": consultDocument(
        "architecture-review",
        "condition",
      ),
      "dispatched": placeDocument("dispatched"),
    },
  },
} as const satisfies InstructionDefinition);
