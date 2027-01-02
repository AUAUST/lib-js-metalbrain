import { freeze } from "@auaust/toolkit/object";

import type { InstructionDefinition } from "#instructions/form";

export const tests = freeze({
  kind: "rule",
  name: "tests",
  title: "Tests",
  description: "Write tests that share their setup and assert behavior no run-to-run variation decides.",
  category: "coding-style",
  default: true,
  // @debt fixed globs follow the tests environment's default `dirs` and `suffix`, missing a project configuring others; deriving them from the tests config needs facts-based rule paths
  paths: ["tests/**", "**/*.test.*"],
  body: { text: "rules/tests" },
} as const satisfies InstructionDefinition);
