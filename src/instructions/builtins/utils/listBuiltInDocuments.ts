import { values } from "@auaust/toolkit/object";

import type { DocumentDefinition } from "#instructions/form";

import * as documents from "#instructions/builtins/definitions/documents";

/**
 * The shared texts metalbrain publishes itself; one renamed keeps its former
 * names in `formerNames`.
 */
export function listBuiltInDocuments(): readonly (DocumentDefinition & {
  readonly formerNames?: readonly string[];
})[] {
  return values(documents);
}
