/**
 * A package shipping instructions to a project.
 */
export interface ContributingPackage {
  /**
   * Root of the package, slash-terminated.
   */
  readonly root: URL;
  /**
   * Name of the package, which definitions name its extensions by.
   */
  readonly name?: string;
  /**
   * Whether each extension the package declares is active, by its name.
   */
  readonly extensions?: Readonly<Record<string, boolean>>;
  /**
   * Whether the package also ships texts of another, which it does not register;
   * without it, one is an error.
   */
  readonly shipsOthers?: boolean;
  /**
   * Whether an instruction was left out unread, so a text of the package may
   * be registered by none.
   */
  readonly isPartial?: boolean;
}
