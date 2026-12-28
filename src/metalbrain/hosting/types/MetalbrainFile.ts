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
   * Whether metalbrain alone writes it, from what other sources state.
   */
  readonly generated: boolean;
  /**
   * Whether Git keeps it.
   */
  readonly committed: boolean;
  /**
   * Whether entries are only added to it, so both sides of a merge are kept.
   */
  readonly appendOnly: boolean;
  /**
   * Whether a formatter may rewrite it.
   */
  readonly formatted: boolean;
  /**
   * Whether it stays local to a checkout though Git may show it.
   */
  readonly local: boolean;
}
