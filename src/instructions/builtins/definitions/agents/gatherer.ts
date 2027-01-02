import { freeze } from "@auaust/toolkit/object";

import { gathering } from "#instructions/builtins/definitions/skills/gathering.ts";
import { claudeWebTools } from "#instructions/constants";
import type { InstructionDefinition } from "#instructions/form";

export const gatherer = freeze({
  kind: "agent",
  name: "gatherer",
  category: "workflow",
  body: gathering.body,
  description: "Gatherer that locates strings and files and runs searches scoped to some domains, files or the web, read-only, reporting the facts found. Dispatch it unasked for reading wider than what you will edit, wherever its run costs less than that reading in your own context.",
  effort: "low",
  thoroughness: "scoped",
  runtimes: {
    claude: {
      model: "sonnet",
      tools: [
        "Read",
        "Bash",
        "Edit",
        "Write",
        "Grep",
        "Glob",
        ...claudeWebTools,
      ],
    },
  },
} as const satisfies InstructionDefinition);
