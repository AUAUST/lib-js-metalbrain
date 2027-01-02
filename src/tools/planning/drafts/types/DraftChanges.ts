export interface DraftChanges {
  readonly title?: string | undefined;
  readonly labels?: readonly string[] | undefined;
  /**
   * Each `<name>=<value>`, several values separated by commas.
   */
  readonly fields: readonly string[];
  readonly blockedBy?: readonly string[] | undefined;
  readonly state?: string | undefined;
  /**
   * The issue to list it under, or `none`.
   */
  readonly parent?: string | undefined;
  readonly after?: string | undefined;
  readonly why?: string | undefined;
  readonly unset: readonly string[];
}
