import type { DocumentHost } from "#metalbrain/instructions/form/ports/DocumentHost.ts";
import type { ExtensionReference } from "#metalbrain/instructions/form/types";

/**
 * What a contributor's check of its own definitions asks of the packages it
 * knows, whatever a project activates.
 */
export interface DefinitionHost extends Pick<
  DocumentHost,
  "findDocument" | "findFact" | "readText"
> {
  /**
   * Whether the check knows the package, one missing where it runs unknown to it.
   */
  holdsPackage(name: string): boolean;
  /**
   * Whether a package registers an agent of the name.
   */
  registersAgent(name: string): boolean;
  /**
   * The entries a rule may name as its readers, by path, under their current
   * and former names.
   */
  readonly readers: readonly string[];
  /**
   * Whether the package declares the extension.
   */
  declaresExtension(extension: ExtensionReference): boolean;
}
