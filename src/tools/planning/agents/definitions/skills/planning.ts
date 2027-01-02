import { freeze } from "@auaust/toolkit/object";

import {
  consultDocument,
  placeDocument,
  type InstructionDefinition,
} from "#instructions";

export const planning = freeze({
  kind: "skill",
  name: "planning",
  title: "Planning",
  description: "Plan work as a tree of GitHub issues (a plan, ordered items, and segments grouping independent ones) without implementing it, as a rolling wave that makes ready the items whose foundation exists and leaves the rest to deepen once the work they build on lands. Use proactively in the main session when the user asks to plan, scope, break down or design work, or to create, restructure or review planned issues, so its questions reach the user directly.",
  category: "workflow",
  body: {
    text: "skills/planning",
    slots: {
      "issue-tree": consultDocument("issue-tree", "always"),
      "analysis": consultDocument("analysis", "always"),
      "request-analysis": consultDocument("request-analysis", "always"),
      "design": placeDocument("design"),
      "main-session": consultDocument(
        {
          text: "skills/planning/main-session",
          slots: { dispatching: consultDocument("dispatching", "sessions") },
        },
        "sessions",
      ),
      "architecture-review": consultDocument(
        "architecture-review",
        "condition",
      ),
      "dispatched": placeDocument("dispatched"),
    },
  },
} as const satisfies InstructionDefinition);
