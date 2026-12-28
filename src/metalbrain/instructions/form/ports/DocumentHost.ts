import type {
  DocumentReference,
  ExtensionReference,
  FactPart,
  InstructionDocument,
} from "#metalbrain/instructions/form/types";
import type { FactDeclaration, FactValue } from "#metalbrain/profile";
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
   * What the package of a fact declares of it, none when it declares no such fact.
   */
  findFact(fact: FactPart): FactDeclaration | undefined;
  /**
   * What the project states of a declared fact, none when it is unstated.
   *
   * @throws {Error} One of its arguments is unknown.
   */
  readFact(fact: FactPart): FactValue | undefined;
  /**
   * Whether the extension is active, one of a package contributing nothing being
   * inactive; none when its package contributes without declaring it.
   */
  hasExtension(extension: ExtensionReference): boolean | undefined;
  /**
   * Whether the project holds the file.
   */
  hasFile(file: File): Promise<boolean>;
  /**
   * Whether the document installs in the project.
   */
  hasDocument(reference: DocumentReference): Promise<boolean>;
}
