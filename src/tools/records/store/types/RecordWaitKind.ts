/**
 * One of the things entries of a record kind may wait on.
 */
export interface RecordWaitKind {
  readonly description: string;
  /**
   * Whether the wait holds the questions it awaits answers to, not a reason.
   */
  readonly asks?: boolean;
}
