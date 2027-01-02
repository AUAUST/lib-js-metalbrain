import { freeze } from "@auaust/toolkit/object";

import type { DocumentDefinition } from "#instructions/form";

export const review = freeze({
  kind: "document",
  name: "review",
  text: "shared/review",
} as const satisfies DocumentDefinition);
