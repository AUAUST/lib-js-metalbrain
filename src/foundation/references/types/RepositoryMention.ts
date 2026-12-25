/**
 * A reference as a text writes it, and the repository it resolves to.
 */
export interface RepositoryMention {
  readonly reference: string;
  /**
   * As `owner/repo`.
   */
  readonly repository: string;
}
