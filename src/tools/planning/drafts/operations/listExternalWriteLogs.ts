import {
  externalWriteLog,
  unnamedOrigin,
} from "#tools/planning/contract/constants";
import { findPublishedLocation } from "#tools/planning/drafts/utils/findPublishedLocation.ts";
import { isExternalWrite } from "#tools/planning/drafts/utils/isExternalWrite.ts";
import type { DisclosurePolicy } from "#project/texts";
import type { IssueLocation } from "#tools/planning/contract";
import type {
  DraftsContext,
  PlanLog,
  PublishedDraft,
} from "#tools/planning/drafts/types";

/**
 * One external-write log line, the publishing repository where `disclosure` lets
 * it be named and `date`, for each Plan of another repository among `drafts`.
 */
export async function listExternalWriteLogs(
  drafts: readonly PublishedDraft[],
  context: DraftsContext,
  numbers: ReadonlyMap<string, IssueLocation>,
  date: string,
  disclosure: DisclosurePolicy,
): Promise<readonly PlanLog[]> {
  const { repository } = context;

  const external = drafts.filter((draft) => {
    return (
      draft.meaning === "plan" &&
      isExternalWrite(draft.access.repository, repository)
    );
  });

  return Promise.all(
    external.map(async (draft) => {
      const origin = await disclosure.nameOrigin(draft.access.repository);

      return {
        plan: findPublishedLocation(draft, context, numbers),
        name: externalWriteLog,
        lines: [`- ${date} · ${origin ?? unnamedOrigin}`],
      };
    }),
  );
}
