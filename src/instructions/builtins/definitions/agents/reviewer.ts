import { freeze } from "@auaust/toolkit/object";

import { reviewing } from "#instructions/builtins/definitions/skills/reviewing.ts";
import { claudeAgentTools } from "#instructions/constants";
import type { InstructionDefinition } from "#instructions/form";

export const reviewer = freeze({
  kind: "agent",
  name: "reviewer",
  formerNames: ["merger"],
  category: "workflow",
  body: reviewing.body,
  description: "Reviewer that reviews the files a commit range changed, as they stand at its dispatch base, starting from the full gate, seeks defects, then cleanup, then simplification, and fixes its findings, editing only those files, the helpers it extracts from them and the `utils` modules holding them. Dispatch it only when a skill you follow or the user asks for a reviewer; otherwise do the work yourself.",
  effort: "medium",
  thoroughness: "standard",
  ceiling: 100_000,
  gate: true,
  runtimes: {
    claude: { model: "opus", tools: claudeAgentTools },
  },
} as const satisfies InstructionDefinition);
