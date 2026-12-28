import { readCachedIssue } from "#tools/planning/reads/operations/readCachedIssue.ts";
import { resolveIssueReadContext } from "#tools/planning/reads/operations/resolveIssueReadContext.ts";
import { findIssueStem } from "#tools/planning/reads/utils/findIssueStem.ts";
import { resolveIssueReference } from "#tools/planning/reads/utils/resolveIssueReference.ts";
import type { IssueLocation } from "#tools/planning/contract";
import type { PlanningHost } from "#tools/planning/host";
import type {
  IssueReadContext,
  IssueTreeEntry,
  IssueTreeRead,
} from "#tools/planning/reads/types";

function renderTreeReference(
  location: IssueLocation,
  context: IssueReadContext,
): string {
  return (
    findIssueStem(location, context) ??
    `${location.repository}#${location.number}`
  );
}

async function readBranch(
  context: IssueReadContext,
  location: IssueLocation,
): Promise<IssueTreeRead> {
  const read = await readCachedIssue(context, location);

  const subIssues = await Promise.all(
    read.issue.subIssues.map(
      (relation): Promise<IssueTreeEntry> | IssueTreeEntry => {
        return relation.state === "closed"
          ? {
              kind: "closed",
              reference: renderTreeReference(relation, context),
              relation,
            }
          : readBranch(context, relation);
      },
    ),
  );

  return {
    kind: "read",
    reference: renderTreeReference(location, context),
    read,
    subIssues,
  };
}

/**
 * Reads the issue `reference` names and every open sub-issue below it, at any
 * depth and in any repository, each from its cached copy; a closed sub-issue
 * stays as its parent's copy holds it, unread with everything below it.
 */
export async function readIssueTree(
  host: PlanningHost,
  reference: string,
): Promise<IssueTreeRead> {
  const context = await resolveIssueReadContext(host);

  return readBranch(context, resolveIssueReference(reference, "read", context));
}
