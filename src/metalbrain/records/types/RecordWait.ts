/**
 * What an entry waits on before it can be taken up, as its `wait` key holds it:
 * `questions` for a kind of wait asking them, otherwise `why`.
 */
export interface RecordWait {
  /**
   * One of the names the kind's `waits` declares, or the ID of another entry.
   */
  readonly on: string;
  /**
   * Why it waits, on one line.
   */
  readonly why?: string;
  /**
   * The questions whose answers it awaits, each on one line.
   */
  readonly questions?: readonly string[];
  /**
   * The commit its sites were read at for that reason, absent when the reason
   * rests on the entry's text alone.
   */
  readonly read?: string;
}
