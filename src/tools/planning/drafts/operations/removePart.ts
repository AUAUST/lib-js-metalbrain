import { openDraft } from "#tools/planning/drafts/operations/openDraft.ts";
import { resolveDraftsContext } from "#tools/planning/drafts/operations/resolveDraftsContext.ts";
import { saveDraft } from "#tools/planning/drafts/operations/saveDraft.ts";
import { endPart } from "#tools/planning/drafts/utils/endPart.ts";
import { readPartNumber } from "#tools/planning/drafts/utils/readPartNumber.ts";
import { renderPart } from "#tools/planning/drafts/utils/renderPart.ts";
import { resolvePartPlace } from "#tools/planning/drafts/utils/resolvePartPlace.ts";
import type { PartAddress } from "#tools/planning/drafts/types";
import type { PlanningHost } from "#tools/planning/host";

/**
 * Removes a numbered part from the draft of `reference`, leaving the note of
 * what became of it when GitHub holds it.
 */
export async function removePart(
  host: PlanningHost,
  reference: string,
  address: PartAddress,
  {
    mergedInto,
    dropped,
  }: {
    readonly mergedInto?: string | undefined;
    readonly dropped?: string | undefined;
  },
): Promise<readonly string[]> {
  if (mergedInto !== undefined && dropped !== undefined) {
    throw new Error("--merged-into and --dropped exclude each other");
  }

  const place = resolvePartPlace(address.section);

  const number = readPartNumber(address.number);

  const note = mergedInto === undefined
    ? dropped && `Dropped because ${dropped.trim()}`
    : `Merged into ${mergedInto.trim()}`;

  if (note !== undefined) {
    renderPart(place, number, `~~${note}~~`, "note");
  }

  const draft = await openDraft(
    host,
    reference,
    await resolveDraftsContext(host),
  );

  const ended = endPart(draft, place, number, note);

  await saveDraft(host, draft);

  return [
    ...draft.lines,
    `${draft.stem}: ${place.where} ${number} removed${ended === "noted" ? ", its note left" : " without a note, later numbers closing up, as GitHub never held it"}`,
  ];
}
