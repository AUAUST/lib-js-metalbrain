import { freeze } from "@auaust/toolkit/object";

export const githubApiVersion = "2026-03-10";

/**
 * The `request` option of one safe to repeat though its method or its GraphQL
 * operation does not tell, as it leaves the same state however often it is sent.
 */
export const repeatableRequest = freeze({ isRepeatable: true } as const);

export const scopesHeader = "x-oauth-scopes";

export const requiredScopes = freeze({
  "repo": freeze(["repo"] as const),
  "read:org": freeze(["read:org", "write:org", "admin:org"] as const),
} as const);

/**
 * The hosts sandboxed commands reach GitHub by: `github.com`, where `git` fetches
 * and pushes, and the API metalbrain's own commands call.
 */
export const githubSites = freeze(["github.com", "api.github.com"] as const);
