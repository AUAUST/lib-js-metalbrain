/**
 * Whether `error` reports a missing path, `ENOENT`, or a parent that is no
 * directory, `ENOTDIR`.
 */
export function isMissingError(error: unknown): boolean {
  return (
    error instanceof Error &&
    "code" in error &&
    (error.code === "ENOENT" || error.code === "ENOTDIR")
  );
}
