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
   * Whether `checkRecords` alone checks its content and what a sync generates
   * from it; `false` for a local file.
   */
  readonly recordsCheckOnly: boolean;
}
