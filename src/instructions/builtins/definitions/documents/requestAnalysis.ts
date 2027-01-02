import { freeze } from "@auaust/toolkit/object";

import type { DocumentDefinition } from "#instructions/form";

export const requestAnalysis = freeze({
  kind: "document",
  name: "request-analysis",
  text: "shared/request-analysis",
  slots: {
    "foreign-checkouts": {
      kind: "condition",
      test: { kind: "file", file: ".claude/skills/shape/foreign-checkouts.md" },
    },
  },
} as const satisfies DocumentDefinition);
