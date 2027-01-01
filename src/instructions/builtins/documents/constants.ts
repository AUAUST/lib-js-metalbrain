import { freeze } from "@auaust/toolkit/object";

import { metalbrainPackage, planningCondition } from "#instructions/constants";
import type { DocumentDefinition } from "#instructions/form";

/**
 * The shared texts metalbrain publishes; one renamed keeps its former names
 * in `formerNames`.
 */
export const builtInDocuments: readonly (DocumentDefinition & {
  readonly formerNames?: readonly string[];
})[] = freeze([
  {
    kind: "document",
    name: "analysis",
    text: "shared/analysis",
  },
  {
    kind: "document",
    name: "architecture-review",
    text: "shared/architecture-review",
  },
  {
    kind: "document",
    name: "compatibility",
    text: "shared/compatibility",
  },
  {
    kind: "document",
    name: "delivery",
    text: "shared/delivery",
    slots: { planning: planningCondition },
  },
  {
    kind: "document",
    name: "design",
    text: "shared/design",
    slots: {
      compatibility: {
        kind: "read",
        need: "condition",
        documents: [{ package: metalbrainPackage, document: "compatibility" }],
      },
    },
  },
  {
    kind: "document",
    name: "dispatched",
    text: "shared/dispatched",
  },
  {
    kind: "document",
    name: "dispatching",
    text: "shared/dispatching",
  },
  {
    kind: "document",
    name: "handoffs",
    text: "shared/handoffs",
  },
  {
    kind: "document",
    name: "housekeeping",
    text: "shared/housekeeping",
  },
  {
    kind: "document",
    name: "request-analysis",
    text: "shared/request-analysis",
    slots: {
      "foreign-checkouts": {
        kind: "condition",
        test: {
          kind: "file",
          file: ".claude/skills/shape/foreign-checkouts.md",
        },
      },
    },
  },
  {
    kind: "document",
    name: "review",
    text: "shared/review",
  },
]);
