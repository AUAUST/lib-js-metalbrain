import { freeze } from "@auaust/toolkit/object";

import type { DocumentDefinition } from "#instructions/form";

export const analysis = freeze({
  kind: "document",
  name: "analysis",
  text: "shared/analysis",
} as const satisfies DocumentDefinition);
