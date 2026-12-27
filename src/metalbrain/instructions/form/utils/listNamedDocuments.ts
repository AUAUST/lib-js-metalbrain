import type {
  DocumentPart,
  DocumentReference,
  InstructionDocument,
} from "#metalbrain/instructions/form/types";

/**
 * The documents a part reads or places.
 */
export function listNamedDocuments(
  part: DocumentPart,
): readonly (InstructionDocument | DocumentReference)[] {
  if (part.kind === "place") {
    return [part.document];
  }

  return part.kind === "read" ? part.documents : [];
}
