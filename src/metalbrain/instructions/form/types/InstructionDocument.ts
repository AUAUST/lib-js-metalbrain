import type { DocumentPart } from "#metalbrain/instructions/form/types/DocumentPart.ts";

/**
 * A Markdown text and what fills the `{{name}}` slots and decides the `{{#name}}`
 * and `{{^name}}` regions it holds.
 */
export interface InstructionDocument {
  /**
   * Path among the texts of the package defining the document, without `.md`,
   * such as `shared/analysis`.
   */
  readonly text: string;
  readonly slots?: Readonly<Record<string, DocumentPart>> | undefined;
}
