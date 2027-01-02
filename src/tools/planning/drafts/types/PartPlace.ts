/**
 * The list holding numbered parts: a section, or the heading under it.
 */
export interface PartPlace {
  readonly section: string;
  readonly group: string | undefined;
  /**
   * As agents cite it, such as `Decisions`.
   */
  readonly where: string;
}
