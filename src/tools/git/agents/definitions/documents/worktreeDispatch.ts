import { freeze } from "@auaust/toolkit/object";

import type { DocumentDefinition } from "#instructions";

export const worktreeDispatch = freeze({
  kind: "document",
  name: "worktree-dispatch",
  text: "shared/worktree-dispatch",
} as const satisfies DocumentDefinition);
