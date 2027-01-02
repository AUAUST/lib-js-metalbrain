import { freeze } from "@auaust/toolkit/object";

import {
  consultDocument,
  placeDocument,
  type InstructionDefinition,
} from "#instructions/form";

export const analysis = freeze({
  kind: "skill",
  name: "analysis",
  title: "Analysis",
  description: "Examine any material for contradictions, gaps, costs and dependencies, to understand a problem, weigh options or settle a design, and deliver the outcome the request needs. Use only when a skill you follow or the user asks for an analyser; never for implementing a decided change, for reviewing a diff or pull request for bugs, or for reviewing planned issues.",
  category: "workflow",
  invocation: "explicit",
  body: {
    text: "skills/analysis",
    slots: {
      "analysis": consultDocument("analysis", "always"),
      "request-analysis": consultDocument("request-analysis", "always"),
      "design": placeDocument("design"),
      "dispatching": consultDocument("dispatching", "condition"),
      "dispatched": placeDocument("dispatched"),
    },
  },
} as const satisfies InstructionDefinition);
