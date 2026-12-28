/**
 * What a package declares of a fact its texts or others may name.
 */
export interface FactDeclaration {
  /**
   * One text, or a list of texts, paths or globs, the latter two read as code.
   */
  readonly holds: "text" | "texts" | "paths" | "globs";
  /**
   * Whether a project may leave it unstated, having no default.
   */
  readonly isOptional?: boolean;
  /**
   * The arguments it takes, or `agents` for the names of registered ones;
   * none without it.
   */
  readonly args?: readonly string[] | "agents";
}
