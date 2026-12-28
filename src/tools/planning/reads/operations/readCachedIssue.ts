import { issueCacheLifetime } from "#tools/planning/reads/constants";
import { createIssueCache } from "#tools/planning/reads/factories/createIssueCache.ts";
import { findIssueDraft } from "#tools/planning/reads/operations/findIssueDraft.ts";
import type { IssueLocation } from "#tools/planning/contract";
import type { IssueRead, IssueReadContext } from "#tools/planning/reads/types";

/**
 * Reads the issue at `location` from its cached copy, fetching or refreshing the
 * copy once it is older than the cache lifetime.
 */
export async function readCachedIssue(
  context: IssueReadContext,
  location: IssueLocation,
): Promise<IssueRead> {
  const cache = createIssueCache(context);

  const stored = await cache.read(location);

  const copy = (
    stored !== undefined && Date.now() - stored.refreshed < issueCacheLifetime
  )
    ? stored
    : await cache.refresh(location, stored, { conditional: true });

  return {
    ...cache.locate(location, copy),
    issue: copy.issue,
    body: copy.body,
    draft: await findIssueDraft(context, location),
  };
}
