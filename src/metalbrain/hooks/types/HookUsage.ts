/**
 * What the process had used at one moment, in milliseconds since it started.
 */
export interface HookUsage {
  readonly cpu: number;
  /**
   * Waiting for input, a timer or another process, the processor free for others.
   */
  readonly idle: number;
}
