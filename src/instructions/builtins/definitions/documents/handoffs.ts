import { freeze } from "@auaust/toolkit/object";

import type { DocumentDefinition } from "#instructions/form";

export const handoffs = freeze({
  kind: "document",
  name: "handoffs",
  text: "shared/handoffs",
} as const satisfies DocumentDefinition);
