import { isString } from "@auaust/toolkit";

/**
 * Whether a request is safe to repeat by its method, as a GraphQL query or as it
 * states itself: one whose answer was lost leaves the same state sent again.
 */
export function isRepeatableRequest({
  method,
  url,
  query,
  request,
}: {
  readonly method: string;
  readonly url: string;
  readonly query?: unknown;
  readonly request?: Readonly<Record<string, unknown>> | undefined;
}): boolean {
  if (method !== "POST" || request?.["isRepeatable"] === true) {
    return true;
  }

  return (
    url === "/graphql" && isString(query) && !/^\s*mutation\b/u.test(query)
  );
}
