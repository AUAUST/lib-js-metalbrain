import {
  externalWriteLog,
  unnamedOrigin,
} from "#metalbrain/planning/issues/contract/constants";
import { findPublishedLocation } from "#metalbrain/planning/issues/drafts/utils/findPublishedLocation.ts";
import { isExternalWrite } from "#metalbrain/planning/issues/drafts/utils/isExternalWrite.ts";
import type { IssueLocation } from "#metalbrain/planning/issues/contract";
import type {
  DraftsContext,
  PlanLog,
  PublishedDraft,
} from "#metalbrain/planning/issues/drafts/types";
import type { DisclosurePolicy } from "#metalbrain/records";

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
