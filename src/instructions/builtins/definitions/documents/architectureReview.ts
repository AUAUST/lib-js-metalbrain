import { freeze } from "@auaust/toolkit/object";

import type { DocumentDefinition } from "#instructions/form";

export const architectureReview = freeze({
  kind: "document",
  name: "architecture-review",
  text: "shared/architecture-review",
} as const satisfies DocumentDefinition);
