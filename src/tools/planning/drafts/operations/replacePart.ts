import { openDraft } from "#tools/planning/drafts/operations/openDraft.ts";
import { resolveDraftsContext } from "#tools/planning/drafts/operations/resolveDraftsContext.ts";
import { saveDraft } from "#tools/planning/drafts/operations/saveDraft.ts";
import { findPart } from "#tools/planning/drafts/utils/findPart.ts";
import { readPartNumber } from "#tools/planning/drafts/utils/readPartNumber.ts";
import { renderPart } from "#tools/planning/drafts/utils/renderPart.ts";
import { resolvePartPlace } from "#tools/planning/drafts/utils/resolvePartPlace.ts";
import type { PartAddress } from "#tools/planning/drafts/types";
import type { PlanningHost } from "#tools/planning/host";

/**
 * Replaces the text of a numbered part of the draft of `reference`, or strikes
 * it with the `finding` disproving it.
 */
export async function replacePart(
  host: PlanningHost,
  reference: string,
  address: PartAddress,
  change: { readonly text: string } | { readonly finding: string },
): Promise<readonly string[]> {
  const place = resolvePartPlace(address.section);

  const number = readPartNumber(address.number);

  const disproves = "finding" in change;

  if (disproves) {
    renderPart(place, number, `~~x~~ ${change.finding}`, "disproven");
  } else {
    renderPart(place, number, change.text);
  }

  const draft = await openDraft(
    host,
    reference,
    await resolveDraftsContext(host),
  );

  const part = findPart(draft, place, number);

  const source = disproves
    ? renderPart(
        place,
        number,
        `~~${part.text}~~ ${change.finding.trim()}`,
        "disproven",
      )
    : renderPart(place, number, change.text);

  draft.body = `${draft.body.slice(0, part.start)}${source}${draft.body.slice(part.end)}`;

  await saveDraft(host, draft);

  return [
    ...draft.lines,
    `${draft.stem}: ${place.where} ${number} ${disproves ? "disproven" : "replaced"}`,
  ];
}
