import { freeze } from "@auaust/toolkit/object";

import { metalbrainPackage } from "#metalbrain/instructions/constants";
import type { DocumentDefinition } from "#metalbrain/instructions/form";

/**
 * The shared texts metalbrain publishes, each stating what its markers read; one
 * renamed keeps its former names in `formerNames`.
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
    name: "foreign-checkouts",
    text: "shared/foreign-checkouts",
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
    name: "issue-tree",
    text: "shared/issue-tree",
  },
  {
    kind: "document",
    name: "request-analysis",
    text: "shared/request-analysis",
  },
  {
    kind: "document",
    name: "review",
    text: "shared/review",
  },
  {
    kind: "document",
    name: "worktree-dispatch",
    text: "shared/worktree-dispatch",
  },
]);
