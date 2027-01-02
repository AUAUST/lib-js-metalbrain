import { freeze } from "@auaust/toolkit/object";

import type { DocumentDefinition } from "#instructions/form";

export const housekeeping = freeze({
  kind: "document",
  name: "housekeeping",
  text: "shared/housekeeping",
} as const satisfies DocumentDefinition);
