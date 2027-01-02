import { splitSections, stripComments } from "#foundation/markdown";
import { listNumberedEntries, renumberEntry } from "#tools/planning/contract";
import { findPart } from "#tools/planning/drafts/utils/findPart.ts";
import { listParts } from "#tools/planning/drafts/utils/listParts.ts";
import { renderPart } from "#tools/planning/drafts/utils/renderPart.ts";
import type { OpenedDraft, PartPlace } from "#tools/planning/drafts/types";

function dropEmptySection(body: string, section: string) {
  const held = splitSections(body, 2).find(({ name }) => name === section);

  if (held === undefined) {
    return body;
  }

  const [, ...content] = held.source.split("\n");

  return stripComments(content.join("\n")).trim() === ""
    ? [
        body.slice(0, held.start).trimEnd(),
        body.slice(held.start + held.source.length).trimStart(),
      ]
        .filter((part) => part !== "")
        .join("\n\n")
    : body;
}

/**
 * Takes the part `number` out of `draft`, its `note` standing under its number
 * when GitHub holds it, the numbers after it closing up otherwise.
 *
 * @throws {Error} When GitHub holds it and `note` is `undefined`.
 */
export function endPart(
  draft: OpenedDraft,
  place: PartPlace,
  number: number,
  note: string | undefined,
): "noted" | "removed" {
  const { body, published, stem } = draft;

  const part = findPart(draft, place, number);

  if (
    published !== undefined &&
    listNumberedEntries(published).has(`${place.where} ${number}`)
  ) {
    if (note === undefined) {
      throw new Error(
        `GitHub holds ${place.where} ${number} of ${stem}: say what became of it with --merged-into, or --dropped for a fact or decision`,
      );
    }

    const source = renderPart(place, number, `~~${note}~~`, "note");

    draft.body = `${body.slice(0, part.start)}${source}${body.slice(part.end)}`;

    return "noted";
  }

  const parts = listParts(body, place);

  const index = parts.findIndex(({ start }) => start === part.start);

  let next = body.slice(0, part.start);

  for (const [offset, follower] of parts.slice(index + 1).entries()) {
    const before = parts[index + offset];

    next += offset === 0 ? "" : body.slice(before?.end, follower.start);

    next += renumberEntry(
      body.slice(follower.start, follower.end),
      number + offset,
    );
  }

  next += body.slice(parts.at(-1)?.end ?? part.end);

  draft.body = dropEmptySection(next, place.section);

  return "removed";
}
