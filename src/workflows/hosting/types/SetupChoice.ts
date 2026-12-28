/**
 * One of what a part of a project's setup can install.
 */
export interface SetupChoice {
  readonly name: string;
  /**
   * Whether it is installed unless the user states otherwise.
   */
  readonly isDefault: boolean;
}
