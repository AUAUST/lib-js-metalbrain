import { freeze } from "@auaust/toolkit/object";

import type { DocumentDefinition } from "#instructions/form";

export const compatibility = freeze({
  kind: "document",
  name: "compatibility",
  text: "shared/compatibility",
} as const satisfies DocumentDefinition);
