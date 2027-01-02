import type { Document } from "yaml";

/**
 * A draft opened for a change, `published` the body GitHub held at its claim,
 * `undefined` for an issue not published yet.
 */
export interface OpenedDraft {
  readonly stem: string;
  readonly manifest: Document;
  body: string;
  readonly published: string | undefined;
  /**
   * What opening it did that its caller reports.
   */
  readonly lines: readonly string[];
}
