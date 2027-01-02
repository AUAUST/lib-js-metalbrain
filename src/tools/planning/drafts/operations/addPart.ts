import { openDraft } from "#tools/planning/drafts/operations/openDraft.ts";
import { resolveDraftsContext } from "#tools/planning/drafts/operations/resolveDraftsContext.ts";
import { saveDraft } from "#tools/planning/drafts/operations/saveDraft.ts";
import { appendPart } from "#tools/planning/drafts/utils/appendPart.ts";
import { findDraftContract } from "#tools/planning/drafts/utils/findDraftContract.ts";
import { renderPart } from "#tools/planning/drafts/utils/renderPart.ts";
import { resolvePartPlace } from "#tools/planning/drafts/utils/resolvePartPlace.ts";
import type { PlanningHost } from "#tools/planning/host";

/**
 * Adds a numbered part to the draft of `reference`, and reports its number.
 */
export async function addPart(
  host: PlanningHost,
  reference: string,
  section: string,
  text: string,
): Promise<readonly string[]> {
  const place = resolvePartPlace(section);

  renderPart(place, 1, text);

  const context = await resolveDraftsContext(host);

  const draft = await openDraft(host, reference, context);

  const number = appendPart(
    draft,
    findDraftContract(draft.manifest, context.contractNames),
    place,
    text,
  );

  await saveDraft(host, draft);

  return [...draft.lines, `${draft.stem}: ${place.where} ${number} added`];
}
