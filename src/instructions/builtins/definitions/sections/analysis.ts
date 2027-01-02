import { freeze } from "@auaust/toolkit/object";

import {
  consultDocument,
  type InstructionDefinition,
} from "#instructions/form";

export const analysis = freeze({
  kind: "section",
  name: "analysis",
  title: "Analysis",
  description: "Thoroughness levels, prior art, formats, dependency choices and the main session's analysis method.",
  category: "workflow",
  default: true,
  body: {
    text: "sections/analysis",
    slots: {
      "request-analysis": consultDocument("request-analysis", "sessions"),
      "analysis-skill": {
        kind: "condition",
        test: { kind: "file", file: ".claude/skills/analysis/analysis.md" },
      },
      "shape-skill": {
        kind: "condition",
        test: { kind: "file", file: ".claude/skills/shape/dispatching.md" },
      },
    },
  },
} as const satisfies InstructionDefinition);
