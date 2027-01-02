import { freeze } from "@auaust/toolkit/object";

import type { DocumentDefinition } from "#instructions";

export const issueTree = freeze({
  kind: "document",
  name: "issue-tree",
  text: "shared/issue-tree",
} as const satisfies DocumentDefinition);
