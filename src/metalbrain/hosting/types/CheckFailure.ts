/**
 * A check that found violations, or could not run.
 */
export interface CheckFailure {
  readonly check: string;
  readonly error: unknown;
}
