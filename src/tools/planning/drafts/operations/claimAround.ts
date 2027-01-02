import { findParentStem } from "#tools/planning/drafts/operations/findParentStem.ts";
import { openDraft } from "#tools/planning/drafts/operations/openDraft.ts";
import { isClaimedStem } from "#tools/planning/drafts/utils/isClaimedStem.ts";
import { listDraftReferences } from "#tools/planning/drafts/utils/listDraftReferences.ts";
import { resolveReferenceStem } from "#tools/planning/drafts/utils/resolveReferenceStem.ts";
import type { DraftsContext, OpenedDraft } from "#tools/planning/drafts/types";
import type { PlanningHost } from "#tools/planning/host";

/**
 * The drafts a publish needs beside the parents `changed` and the moved issue
 * `stem`: what lists each changed Segment, and every issue below the moved one,
 * whose header lines name their ancestors.
 *
 * @throws {Error} When `target`, its new parent, is one of those below it.
 */
export async function claimAround(
  host: PlanningHost,
  stem: string,
  target: string | undefined,
  changed: readonly OpenedDraft[],
  context: DraftsContext,
): Promise<readonly OpenedDraft[]> {
  const around: OpenedDraft[] = [];

  function findType({ manifest }: OpenedDraft) {
    return manifest.get("type");
  }

  for (const draft of changed) {
    if (findType(draft) !== context.contractNames.types.segment) {
      continue;
    }

    const holder = await findParentStem(host, draft.stem, context);

    if (holder !== undefined) {
      around.push(await openDraft(host, holder, context));
    }
  }

  async function claimBelow(above: string) {
    if (above === target) {
      throw new Error(`${stem} cannot move under ${target}, which is below it`);
    }

    const draft = await openDraft(host, above, context);

    around.push(draft);

    if (findType(draft) === context.contractNames.types.plan) {
      return;
    }

    for (const child of listDraftReferences(draft.manifest.toJS().subIssues)) {
      await claimBelow(resolveReferenceStem(child, context));
    }
  }

  if (isClaimedStem(stem)) {
    await claimBelow(stem);
  }

  return around;
}
