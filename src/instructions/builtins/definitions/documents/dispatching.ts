import { freeze } from "@auaust/toolkit/object";

import type { DocumentDefinition } from "#instructions/form";

export const dispatching = freeze({
  kind: "document",
  name: "dispatching",
  text: "shared/dispatching",
} as const satisfies DocumentDefinition);
