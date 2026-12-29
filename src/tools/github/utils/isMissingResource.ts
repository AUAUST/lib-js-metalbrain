import { RequestError } from "@octokit/request-error";

/**
 * Whether GitHub answered that the resource does not exist, `410` standing
 * for a deleted issue.
 */
export function isMissingResource(error: unknown): boolean {
  return (
    error instanceof RequestError &&
    (error.status === 404 || error.status === 410)
  );
}
