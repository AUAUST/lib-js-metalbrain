import { freeze } from "@auaust/toolkit/object";

import { consultDocument, type InstructionDefinition } from "#instructions";
import { metalbrainPackage } from "#instructions/constants";

export const walking = freeze({
  kind: "skill",
  name: "walking",
  title: "Walking",
  description: "Walk a planned tree of GitHub issues in order, dispatching each leaf to a worker or debugger, then reviewing and committing it. Use only when the user asks to walk an issue tree.",
  category: "workflow",
  invocation: "explicit",
  body: {
    text: "skills/walking",
    slots: {
      "dispatching": consultDocument("dispatching", "always"),
      "worktree-dispatch": consultDocument("worktree-dispatch", "always"),
      "stops": consultDocument({ text: "skills/walking/stops" }, "always"),
      "autonomous": consultDocument(
        { text: "skills/walking/autonomous" },
        "condition",
      ),
      "cross-repository": consultDocument(
        {
          text: "skills/walking/cross-repository",
          slots: {
            "foreign-checkouts": consultDocument(
              "foreign-checkouts",
              "condition",
            ),
          },
        },
        "condition",
      ),
      "housekeeping": consultDocument("housekeeping", "condition"),
      "agent-limits": {
        kind: "fact",
        package: metalbrainPackage,
        name: "agent-limits",
        args: ["worker", "debugger", "writer", "reviewer", "consultant"],
      },
    },
  },
} as const satisfies InstructionDefinition);
