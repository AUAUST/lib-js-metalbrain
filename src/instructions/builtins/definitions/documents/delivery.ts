import { freeze } from "@auaust/toolkit/object";

import { whenPlanning, type DocumentDefinition } from "#instructions/form";

export const delivery = freeze({
  kind: "document",
  name: "delivery",
  text: "shared/delivery",
  slots: { planning: whenPlanning() },
} as const satisfies DocumentDefinition);
