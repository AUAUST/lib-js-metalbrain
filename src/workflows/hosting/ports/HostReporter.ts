/**
 * What metalbrain calls on the reporter a host hands in.
 */
export interface HostReporter {
  /**
   * Reports what needs action.
   */
  warn(text: string): void;
  /**
   * Reports what needs none.
   */
  info(text: string): void;
}
