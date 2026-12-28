import { findIssueStem } from "#tools/planning/reads/utils/findIssueStem.ts";
import { locateDraft } from "#tools/planning/reads/utils/locateDraft.ts";
import type { IssueLocation } from "#tools/planning/contract";
import type { IssueReadContext } from "#tools/planning/reads/types";
import type { File } from "#types";

export async function findIssueDraft(
  context: IssueReadContext,
  location: IssueLocation,
): Promise<File | undefined> {
  const stem = findIssueStem(location, context);

  if (stem === undefined) {
    return;
  }

  const draft = locateDraft(stem);

  return (await context.filesystem.exists(draft)) ? draft : undefined;
}
