import { freeze } from "@auaust/toolkit/object";

import { metalbrainPackage } from "#instructions/constants";
import type { InstructionDefinition } from "#instructions";

export const debt = freeze({
  kind: "rule",
  name: "debt",
  title: "Debt markers",
  description: "Tell debt from bugs and provisional choices in code, and mark it.",
  category: "workflow",
  default: true,
  paths: [
    {
      kind: "fact",
      package: metalbrainPackage,
      name: "code-files",
    },
  ],
  readers: {
    "rules/agent-records": "condition",
    "skills/debugging": "always",
    "skills/implement": "always",
    "skills/reviewing": "always",
  },
  body: {
    text: "rules/debt",
  },
} as const satisfies InstructionDefinition);
