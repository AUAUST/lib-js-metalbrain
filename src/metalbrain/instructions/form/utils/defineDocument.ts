import type { InstructionDocument } from "#metalbrain/instructions/form/types";

/**
 * Types a document several instructions may read or place, kept as the
 * plain data given.
 */
export function defineDocument<const Document extends InstructionDocument>(
  document: Document,
): Document {
  return document;
}
