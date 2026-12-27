import type { FactValue } from "#metalbrain/facts";
import type {
  DocumentReference,
  FactPart,
  InstructionDocument,
} from "#metalbrain/instructions/form/types";
import type { File } from "#types";

/**
 * What rendering a document asks of the project it installs in.
 */
export interface DocumentHost {
  /**
   * The Markdown of the text a package holds at a path without `.md`.
   */
  readText(text: string, owner: string): Promise<string>;
  /**
   * The document a package publishes under a name, none when it publishes none.
   */
  findDocument(reference: DocumentReference): InstructionDocument | undefined;
  /**
   * Where the text of a package installs for the reader rendered for.
   */
  locate(text: string, owner: string): File;
  /**
   * What the project states of a fact, none when it is unstated.
   *
   * @throws {Error} The fact or one of its arguments is unknown.
   */
  readFact(fact: FactPart): FactValue | undefined;
  /**
   * Whether the extension is active.
   */
  hasExtension(name: string): boolean;
  /**
   * Whether the project holds the file.
   */
  hasFile(file: File): Promise<boolean>;
  /**
   * Whether the document installs in the project.
   */
  hasDocument(reference: DocumentReference): boolean;
}
