import { freeze } from "@auaust/toolkit/object";

import { metalbrainPackage } from "#instructions/constants";
import {
  consultDocument,
  placeDocument,
  whenPlanning,
  type InstructionDefinition,
} from "#instructions/form";

export const shape = freeze({
  kind: "skill",
  name: "shape",
  title: "Shape",
  description: "Shape, with the user, an idea whose definition or approach is not yet clear; settle its requirements while agents investigate and implement in the background, until it is implemented, planned, recorded in the backlog or dropped. Use only when the user invokes it.",
  category: "workflow",
  invocation: "explicit",
  body: {
    text: "skills/shape",
    slots: {
      "analysis": consultDocument("analysis", "always"),
      "request-analysis": consultDocument("request-analysis", "always"),
      "design": placeDocument("design"),
      "planning": whenPlanning(),
      "architecture-review": consultDocument(
        "architecture-review",
        "condition",
      ),
      "dispatching": consultDocument("dispatching", "condition"),
      "foreign-checkouts": consultDocument("foreign-checkouts", "condition"),
      "review": consultDocument("review", "condition"),
      "worktree-dispatch": consultDocument("worktree-dispatch", "condition"),
      "drafting": consultDocument(
        {
          text: "skills/shape/drafting",
          slots: { housekeeping: consultDocument("housekeeping", "condition") },
        },
        "condition",
      ),
      "planning-file": consultDocument(
        { text: "skills/shape/planning" },
        "condition",
      ),
      "walk-review": consultDocument(
        { text: "skills/shape/walk-review" },
        "condition",
      ),
      "agent-limits": {
        kind: "fact",
        package: metalbrainPackage,
        name: "agent-limits",
        args: ["worker", "debugger", "writer", "analyser", "gatherer"],
      },
    },
  },
} as const satisfies InstructionDefinition);
