import type { InstructionDocument } from "#instructions/form";

/**
 * A document a package publishes to every other.
 */
export interface PublishedDocument {
  /**
   * Name of the package.
   */
  readonly package: string;
  /**
   * Root of the package, or folder of its contributor's texts, slash-terminated.
   */
  readonly origin: URL;
  /**
   * The document's name, then its former ones.
   */
  readonly names: readonly string[];
  readonly document: InstructionDocument;
}
