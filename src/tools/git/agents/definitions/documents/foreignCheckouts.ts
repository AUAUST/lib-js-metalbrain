import { freeze } from "@auaust/toolkit/object";

import type { DocumentDefinition } from "#instructions";

export const foreignCheckouts = freeze({
  kind: "document",
  name: "foreign-checkouts",
  text: "shared/foreign-checkouts",
} as const satisfies DocumentDefinition);
