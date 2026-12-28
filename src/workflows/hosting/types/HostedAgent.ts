/**
 * An agent metalbrain has a runtime for.
 */
export interface HostedAgent {
  readonly name: string;
  /**
   * The variable set in the commands it runs.
   */
  readonly shellVariable: string;
}
