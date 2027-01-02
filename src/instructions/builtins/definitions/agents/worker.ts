import { freeze } from "@auaust/toolkit/object";

import { implement } from "#instructions/builtins/definitions/skills/implement.ts";
import { claudeAgentTools } from "#instructions/constants";
import type { InstructionDefinition } from "#instructions/form";

export const worker = freeze({
  kind: "agent",
  name: "worker",
  category: "workflow",
  body: implement.body,
  description: "Worker that implements specified changes (issues, drafts, a brief or a request), designing the code that delivers their end state, and stops to report when a specification cannot hold as written or its work reaches past what it settles. Dispatch it only when a skill you follow or the user asks for a worker; otherwise do the work yourself.",
  effort: "medium",
  thoroughness: "standard",
  gate: true,
  runtimes: {
    claude: { model: "opus", tools: claudeAgentTools },
  },
} as const satisfies InstructionDefinition);
