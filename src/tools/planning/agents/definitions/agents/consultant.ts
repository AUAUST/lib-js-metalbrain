import { freeze } from "@auaust/toolkit/object";

import { claudeAgentTools } from "#instructions/constants";
import { consultant as consultantSkill } from "#tools/planning/agents/definitions/skills/consultant.ts";
import type { InstructionDefinition } from "#instructions";

export const consultant = freeze({
  kind: "agent",
  name: "consultant",
  category: "workflow",
  body: consultantSkill.body,
  description: "Consultant subagent, never for direct requests. The walker starts it on first need and resumes it to settle what the walk raises against the plan and edit the issues it changes.",
  effort: "medium",
  thoroughness: "standard",
  ceiling: 100_000,
  runtimes: {
    claude: { model: "opus", tools: claudeAgentTools },
  },
} as const satisfies InstructionDefinition);
