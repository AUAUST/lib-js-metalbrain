import { freeze } from "@auaust/toolkit/object";

import type { DocumentDefinition } from "#instructions/form";

export const dispatched = freeze({
  kind: "document",
  name: "dispatched",
  text: "shared/dispatched",
} as const satisfies DocumentDefinition);
