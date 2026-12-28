import { readCachedIssue } from "#tools/planning/reads/operations/readCachedIssue.ts";
import { resolveIssueReadContext } from "#tools/planning/reads/operations/resolveIssueReadContext.ts";
import { resolveIssueReference } from "#tools/planning/reads/utils/resolveIssueReference.ts";
import type { PlanningHost } from "#tools/planning/host";
import type { IssueRead } from "#tools/planning/reads/types";

/**
 * Reads the issue `reference` names, as `claim` takes it, from its cached copy.
 */
export async function readIssue(
  host: PlanningHost,
  reference: string,
): Promise<IssueRead> {
  const context = await resolveIssueReadContext(host);

  return readCachedIssue(
    context,
    resolveIssueReference(reference, "read", context),
  );
}
