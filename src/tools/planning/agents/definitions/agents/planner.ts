import { freeze } from "@auaust/toolkit/object";

import { claudeAgentTools } from "#instructions/constants";
import { planning } from "#tools/planning/agents/definitions/skills/planning.ts";
import type { InstructionDefinition } from "#instructions";

export const planner = freeze({
  kind: "agent",
  name: "planner",
  category: "workflow",
  body: planning.body,
  description: "Planner subagent, never for direct requests. A planning session starts one to deepen the items tied to Model-section contracts.",
  effort: "medium",
  thoroughness: "standard",
  runtimes: {
    claude: { model: "opus", tools: claudeAgentTools },
  },
} as const satisfies InstructionDefinition);
