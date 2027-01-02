import { freeze } from "@auaust/toolkit/object";

import { debugging } from "#instructions/builtins/definitions/skills/debugging.ts";
import { claudeAgentTools } from "#instructions/constants";
import type { InstructionDefinition } from "#instructions/form";

export const debuggerAgent = freeze({
  kind: "agent",
  name: "debugger",
  category: "workflow",
  body: debugging.body,
  description: "Debugger that investigates a bug, issue, backlog entry, debt marker or reported failure, fixes it at its root when the fix is contained, and otherwise writes the fix up as an issue or backlog entry. Dispatch it unasked for a failure to investigate apart from your work, wherever its run costs less than the investigation in your own context.",
  effort: "medium",
  thoroughness: "standard",
  efforts: {
    trivial: "low",
    complex: "high",
  },
  gate: true,
  runtimes: {
    claude: { model: "opus", tools: [...claudeAgentTools, "Agent"] },
  },
} as const satisfies InstructionDefinition);
