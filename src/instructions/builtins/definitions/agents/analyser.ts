import { freeze } from "@auaust/toolkit/object";

import { analysis } from "#instructions/builtins/definitions/skills/analysis.ts";
import { claudeAgentTools, claudeWebTools } from "#instructions/constants";
import type { InstructionDefinition } from "#instructions/form";

export const analyser = freeze({
  kind: "agent",
  name: "analyser",
  category: "workflow",
  body: analysis.body,
  description: "Analyser that examines any material for contradictions, gaps, costs and dependencies, works out the ideal solution and reach when the subject is a change, and delivers the outcome the request implies, in the shape it needs, suggesting or asking for one when the request leaves it open. Dispatch it unasked for an investigation or design question your next step does not wait on, wherever its run costs less than the work in your own context; at high effort only when the user asks for it.",
  effort: "medium",
  thoroughness: "scoped",
  runtimes: {
    claude: {
      model: "opus",
      tools: [...claudeAgentTools, ...claudeWebTools, "Agent"],
    },
  },
} as const satisfies InstructionDefinition);
