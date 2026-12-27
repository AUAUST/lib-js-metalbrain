import type { InstructionDocument } from "#metalbrain/instructions/form";

/**
 * A document a package publishes to every other.
 */
export interface PublishedDocument {
  /**
   * Name of the package.
   */
  readonly package: string;
  /**
   * Root of the package, slash-terminated.
   */
  readonly origin: URL;
  /**
   * The document's name, then its former ones.
   */
  readonly names: readonly string[];
  readonly document: InstructionDocument;
  /**
   * Whether its text is written with markers, `false` without it.
   */
  readonly hasMarkers?: boolean;
}
