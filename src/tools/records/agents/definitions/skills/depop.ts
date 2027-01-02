import { freeze } from "@auaust/toolkit/object";

import {
  consultDocument,
  whenPlanning,
  type InstructionDefinition,
} from "#instructions";
import { metalbrainPackage } from "#instructions/constants";

export const depop = freeze({
  kind: "skill",
  name: "depop",
  title: "Depop",
  description: "Work through a project's backlog for hours, without known steps, sorting it, then dispatching one group of entries after another to be fixed and reviewed, and report what the project gained and what waits on the user. Use only when the user invokes it.",
  category: "workflow",
  invocation: "explicit",
  body: {
    text: "skills/depop",
    slots: {
      "planning": whenPlanning(),
      "dispatching": consultDocument("dispatching", "always"),
      "worktree-dispatch": consultDocument("worktree-dispatch", "always"),
      "agent-limits": {
        kind: "fact",
        package: metalbrainPackage,
        name: "agent-limits",
        args: ["analyser", "debugger", "reviewer"],
      },
    },
  },
} as const satisfies InstructionDefinition);
