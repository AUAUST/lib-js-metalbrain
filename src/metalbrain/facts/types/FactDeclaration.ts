/**
 * What a package declares of a fact its texts or others may name.
 */
export interface FactDeclaration {
  readonly holds: "text" | "list";
  /**
   * Whether a project may leave it unstated, having no default.
   */
  readonly isOptional?: boolean;
  /**
   * The arguments it takes, or `agents` for the names of installed ones;
   * none without it.
   */
  readonly args?: readonly string[] | "agents";
}
