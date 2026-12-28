import type {
  DocumentReference,
  InstructionDocument,
} from "#instructions/form/types";

export function isDocumentReference(
  document: InstructionDocument | DocumentReference,
): document is DocumentReference {
  return "package" in document;
}
