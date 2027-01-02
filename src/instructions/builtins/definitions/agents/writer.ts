import { freeze } from "@auaust/toolkit/object";

import { instructionWriting } from "#instructions/builtins/definitions/skills/instructionWriting.ts";
import { claudeAgentTools, claudeWebTools } from "#instructions/constants";
import type { InstructionDefinition } from "#instructions/form";

export const writer = freeze({
  kind: "agent",
  name: "writer",
  category: "workflow",
  body: instructionWriting.body,
  description: "Writer that reads a request about agent instructions as a symptom, derives the behavior it implies, and generalises, merges and cuts the instructions until every agent reading them behaves so in the fewest words; under a read-only brief, it audits instructions without fixing. Dispatch it once, at your work's end, for every change to agent instructions gathered by then, each stated as an end state, never as files or wording, and read-only to audit instructions; never write those instructions yourself.",
  effort: "medium",
  thoroughness: "standard",
  efforts: {
    trivial: "low",
    complex: "high",
  },
  runtimes: {
    claude: {
      model: "opus",
      tools: [...claudeAgentTools, ...claudeWebTools, "Agent"],
    },
  },
} as const satisfies InstructionDefinition);
