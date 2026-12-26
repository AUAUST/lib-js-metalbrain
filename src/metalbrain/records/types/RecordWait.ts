/**
 * What an entry waits on before it can be taken up, as its `wait` key holds it.
 */
export interface RecordWait {
  /**
   * One of the names the kind's `waits` declares.
   */
  readonly on: string;
  /**
   * Why it waits, on one line.
   */
  readonly why: string;
  /**
   * The commit its sites were read at for that reason, absent when the reason
   * rests on the entry's text alone.
   */
  readonly read?: string;
}
