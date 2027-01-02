import { freeze } from "@auaust/toolkit/object";

import { consultDocument, type DocumentDefinition } from "#instructions/form";

export const design = freeze({
  kind: "document",
  name: "design",
  text: "shared/design",
  slots: { compatibility: consultDocument("compatibility", "condition") },
} as const satisfies DocumentDefinition);
