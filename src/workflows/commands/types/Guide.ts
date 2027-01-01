/**
 * A guide reaching a project, as its command lists and prints it.
 */
export interface Guide {
  readonly name: string;
  readonly title: string;
  /**
   * When the guide helps.
   */
  readonly description: string;
  /**
   * The guide's text, filled for the project.
   */
  render(): Promise<string>;
}
