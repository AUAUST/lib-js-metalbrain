import type { InstructionDocument } from "#instructions/form";
import type { PublishedDocument } from "#instructions/types/PublishedDocument.ts";

/**
 * What an instruction file is rendered from: a document a package defines.
 */
export interface InstructionText {
  readonly document: InstructionDocument;
  readonly package: string;
  /**
   * Every document the project's packages publish, which it may name.
   */
  readonly published: readonly PublishedDocument[];
}
