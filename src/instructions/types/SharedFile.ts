import type { SupportingText } from "#instructions/types/SupportingText.ts";

/**
 * A supporting text several skills share.
 */
export interface SharedFile extends SupportingText {
  /**
   * Names of the shared files a document reads, those its markers name aside.
   */
  readonly reads: readonly string[];
}
