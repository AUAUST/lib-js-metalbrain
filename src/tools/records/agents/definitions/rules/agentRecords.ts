import { freeze } from "@auaust/toolkit/object";

import { metalbrainPackage } from "#instructions/constants";
import type { InstructionDefinition } from "#instructions";

export const agentRecords = freeze({
  kind: "rule",
  name: "agent-records",
  title: "Agent records",
  description: "Record friction, instruction lapses, discarded solutions, missing capabilities and debt so recurring ones surface.",
  category: "workflow",
  default: true,
  body: {
    text: "rules/agent-records",
    slots: {
      "debt": {
        kind: "condition",
        test: { kind: "file", file: ".claude/rules/debt.md" },
      },
      "declared-logs": {
        kind: "fact",
        package: metalbrainPackage,
        name: "declared-logs",
        join: "lines",
      },
    },
  },
} as const satisfies InstructionDefinition);
