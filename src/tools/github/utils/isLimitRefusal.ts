/**
 * Whether one of GitHub's limits, not the request itself, caused a failure.
 */
export function isLimitRefusal({
  message,
}: {
  readonly message: string;
}): boolean {
  return /rate limit/iu.test(message);
}
