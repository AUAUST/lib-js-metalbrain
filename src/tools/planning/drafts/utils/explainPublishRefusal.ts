import { RequestError } from "@octokit/request-error";

/**
 * What to report of `error`, met publishing from the repository `current`: itself,
 * or what GitHub requires when it refused a link or a write to another repository.
 */
export function explainPublishRefusal(
  error: unknown,
  current: string | undefined,
): unknown {
  if (!(error instanceof RequestError)) {
    return error;
  }

  const repository = /\/repos\/([\w.-]+\/[\w.-]+)\//.exec(
    new URL(error.request.url).pathname,
  )?.[1];

  if (repository === undefined) {
    return error;
  }

  if (
    (error.status === 403 || error.status === 404) &&
    repository.toLowerCase() !== current?.toLowerCase()
  ) {
    return new Error(
      `${repository} refused the write (${error.status}): publishing there needs \`repo\` on a classic or \`gh\` token, or Issues read and write on ${repository} for a fine-grained token`,
      { cause: error },
    );
  }

  if (
    error.status === 422 &&
    /\/(?:sub_issues|dependencies\/blocked_by)$/.test(error.request.url)
  ) {
    return new Error(
      `GitHub refused a link on an issue of ${repository} (422): a sub-issue must share its parent's owner, and GitHub does not document blocked-by across repositories; ${error.message}`,
      { cause: error },
    );
  }

  return error;
}
