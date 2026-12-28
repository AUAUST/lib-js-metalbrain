import { splitRepository } from "#tools/github";
import { includesIssue } from "#tools/planning/contract";
import { findPublishedLocation } from "#tools/planning/drafts/utils/findPublishedLocation.ts";
import { listDraftReferences } from "#tools/planning/drafts/utils/listDraftReferences.ts";
import { resolveIssueLocation } from "#tools/planning/drafts/utils/resolveIssueLocation.ts";
import type { Publication, PublishedDraft } from "#tools/planning/drafts/types";
import type { IssueWriteRecorder } from "#tools/planning/reads";

export async function detachSubIssues(
  { context, numbers }: Publication,
  draft: PublishedDraft,
  wrote: IssueWriteRecorder,
): Promise<void> {
  const { manifest, remote, access } = draft;

  if (manifest.subIssues === undefined) {
    return;
  }

  const desired = listDraftReferences(manifest.subIssues).map((reference) => {
    return resolveIssueLocation(reference, context, numbers);
  });

  for (const child of remote?.subIssues ?? []) {
    if (includesIssue(desired, child)) {
      continue;
    }

    wrote(child);

    await access.client.request(
      "DELETE /repos/{owner}/{repo}/issues/{issue_number}/sub_issue",
      {
        ...splitRepository(access.repository),
        issue_number: findPublishedLocation(draft, context, numbers).number,
        sub_issue_id: child.id,
      },
    );
  }
}
