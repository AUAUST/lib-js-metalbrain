import { Document } from "yaml";

import { createGithubClient } from "#tools/github";
import {
  fetchIssue,
  findContractMeaning,
  findIssueContract,
  type IssueAccess,
} from "#tools/planning/contract";
import { resolveDraftsContext } from "#tools/planning/drafts/operations/resolveDraftsContext.ts";
import { writeFieldValue } from "#tools/planning/drafts/operations/writeFieldValue.ts";
import { findBlockersField } from "#tools/planning/drafts/utils/findBlockersField.ts";
import { listManifestOptions } from "#tools/planning/drafts/utils/listManifestOptions.ts";
import { listTypeFields } from "#tools/planning/drafts/utils/listTypeFields.ts";
import { locateFetchedIssue } from "#tools/planning/drafts/utils/locateFetchedIssue.ts";
import { readIssueManifest } from "#tools/planning/drafts/utils/readIssueManifest.ts";
import { renderDraft } from "#tools/planning/drafts/utils/renderDraft.ts";
import { resolveManifestTarget } from "#tools/planning/drafts/utils/resolveManifestTarget.ts";
import { toDraftBody } from "#tools/planning/drafts/utils/toDraftBody.ts";
import { toLocalStem } from "#tools/planning/drafts/utils/toLocalStem.ts";
import {
  locateDraft,
  refreshAfterWrites,
  resolveIssueReference,
} from "#tools/planning/reads";
import type { PlanningHost } from "#tools/planning/host";

export async function claimIssues(
  host: PlanningHost,
  references: readonly string[],
): Promise<readonly string[]> {
  const { filesystem } = host.workspace;

  const context = await resolveDraftsContext(host);

  const claimed = references.map((reference) => {
    const location = resolveIssueReference(reference, "claim", context);

    return {
      ...location,
      stem: toLocalStem(location, context),
    };
  });

  for (const { stem } of claimed) {
    if (await filesystem.exists(locateDraft(stem))) {
      throw new Error(
        `${locateDraft(stem)} exists: publish or delete it before claiming ${stem} again`,
      );
    }
  }

  const client = await createGithubClient();

  const drafting = context.contractNames.options.drafting;

  await refreshAfterWrites(host, async (wrote) => {
    for (const { repository, stem, number } of claimed) {
      const access: IssueAccess = {
        repository,
        client,
        contractNames: context.contractNames,
      };

      const target = resolveManifestTarget(context.snapshot, repository);

      const issue = await fetchIssue(access, number);

      const contract = findIssueContract(
        findContractMeaning(context.contractNames, issue.type),
      );

      const manifest = readIssueManifest(issue, target, context);

      await filesystem.write(
        locateFetchedIssue(stem),
        renderDraft(new Document(manifest), issue.body),
      );

      await filesystem.write(
        locateDraft(stem),
        renderDraft(
          new Document(manifest),
          toDraftBody(issue.body, repository, context, contract),
          listManifestOptions(target, listTypeFields(target, issue.type)),
        ),
      );

      if (
        repository === context.repository &&
        !issue.blockers.includes(drafting)
      ) {
        wrote({ repository, number });

        await writeFieldValue(
          access,
          number,
          findBlockersField(target, context.contractNames),
          issue.blockers,
          [...issue.blockers, drafting],
        );
      }

      await host.settler.formatWrites();

      await host.settler.settle();
    }
  });

  return claimed.map(({ stem }) => stem);
}
