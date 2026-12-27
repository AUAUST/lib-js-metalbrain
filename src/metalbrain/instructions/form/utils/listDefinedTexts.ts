import { values } from "@auaust/toolkit/object";

import { isDocumentReference } from "#metalbrain/instructions/form/utils/isDocumentReference.ts";
import { listNamedDocuments } from "#metalbrain/instructions/form/utils/listNamedDocuments.ts";
import type { InstructionDocument } from "#metalbrain/instructions/form/types";

/**
 * The texts of its own package a document is made of: its text and those of the
 * documents its slots define.
 */
export function listDefinedTexts({
  text,
  slots = {},
}: InstructionDocument): readonly string[] {
  return [
    text,
    ...values(slots)
      .flatMap(listNamedDocuments)
      .flatMap((document) => {
        return isDocumentReference(document) ? [] : listDefinedTexts(document);
      }),
  ];
}
