import { values } from "@auaust/toolkit/object";

import { isDocumentReference } from "#metalbrain/instructions/form/utils/isDocumentReference.ts";
import type { InstructionDocument } from "#metalbrain/instructions/form/types";

/**
 * The texts of its own package a document is made of: its text and those of the
 * documents its slots define.
 */
export function listDefinedTexts({
  text,
  slots = {},
}: InstructionDocument): readonly string[] {
  const named = values(slots).flatMap((part) => {
    if (part.kind === "place") {
      return [part.document];
    }

    return part.kind === "read" ? part.documents : [];
  });

  return [
    text,
    ...named.flatMap((document) => {
      return isDocumentReference(document) ? [] : listDefinedTexts(document);
    }),
  ];
}
