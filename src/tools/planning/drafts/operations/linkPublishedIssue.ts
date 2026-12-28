import { splitRepository } from "#tools/github";
import { includesIssue } from "#tools/planning/contract";
import { linkSubIssues } from "#tools/planning/drafts/operations/linkSubIssues.ts";
import { findPublishedLocation } from "#tools/planning/drafts/utils/findPublishedLocation.ts";
import { listDraftReferences } from "#tools/planning/drafts/utils/listDraftReferences.ts";
import { resolveIssueLocation } from "#tools/planning/drafts/utils/resolveIssueLocation.ts";
import type { Publication, PublishedDraft } from "#tools/planning/drafts/types";
import type { IssueWriteRecorder } from "#tools/planning/reads";

export async function linkPublishedIssue(
  { context, lookup, numbers }: Publication,
  draft: PublishedDraft,
  wrote: IssueWriteRecorder,
): Promise<void> {
  const { manifest, remote, access } = draft;

  const { number } = findPublishedLocation(draft, context, numbers);

  const route = {
    ...splitRepository(access.repository),
    issue_number: number,
  };

  if (manifest.subIssues !== undefined) {
    const desired = listDraftReferences(manifest.subIssues).map((reference) => {
      return resolveIssueLocation(reference, context, numbers);
    });

    const current = (remote?.subIssues ?? []).filter((child) => {
      return includesIssue(desired, child);
    });

    await linkSubIssues(access, lookup, number, current, desired, wrote);
  }

  if (manifest.blockedBy === undefined) {
    return;
  }

  const blocking = manifest.blockedBy.map((reference) => {
    return resolveIssueLocation(reference, context, numbers);
  });

  for (const blocker of remote?.blockedBy ?? []) {
    if (!includesIssue(blocking, blocker)) {
      await access.client.request(
        "DELETE /repos/{owner}/{repo}/issues/{issue_number}/dependencies/blocked_by/{issue_id}",
        { ...route, issue_id: blocker.id },
      );
    }
  }

  for (const blocker of blocking.filter((location) => {
    return !includesIssue(remote?.blockedBy ?? [], location);
  })) {
    const { id } = await lookup.find(blocker);

    await access.client.request(
      "POST /repos/{owner}/{repo}/issues/{issue_number}/dependencies/blocked_by",
      { ...route, issue_id: id },
    );
  }
}
