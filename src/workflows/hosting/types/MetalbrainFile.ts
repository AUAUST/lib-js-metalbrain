/**
 * A file, or set of files, metalbrain keeps in a project.
 */
export interface MetalbrainFile {
  readonly name: string;
  /**
   * What matches it, from the project's root, in .gitignore syntax.
   */
  readonly globs: readonly string[];
  /**
   * Whether it stays local to a checkout though Git may show it.
   */
  readonly local: boolean;
  /**
   * Whether no check but `checkRecords` reads its content, the lint plugin
   * included; `false` for a local file, left unchecked.
   */
  readonly recordsCheckOnly: boolean;
}
