import { listParts } from "#tools/planning/drafts/utils/listParts.ts";
import type { SectionEntry } from "#tools/planning/contract";
import type { OpenedDraft, PartPlace } from "#tools/planning/drafts/types";

/**
 * The live part `number` of the list at `place`, its text free of the indent
 * its number gives it.
 *
 * @throws {Error} When the draft holds none, or it has ended.
 */
export function findPart(
  { stem, body }: OpenedDraft,
  place: PartPlace,
  number: number,
): SectionEntry {
  const parts = listParts(body, place);

  const part = parts.find((candidate) => candidate.number === number);

  if (part === undefined) {
    const numbers = parts.flatMap((candidate) => {
      return candidate.number ?? [];
    });

    throw new Error(
      `${stem} has no ${place.where} ${number}: it holds ${numbers.join(", ") || "none"}`,
    );
  }

  if (part.ending !== undefined) {
    throw new Error(`${place.where} ${number} of ${stem} has already ended`);
  }

  const source = body.slice(part.start, part.end).trim();

  const width = source.length - part.text.length;

  return {
    ...part,
    text: part.text.replaceAll(
      new RegExp(String.raw`\n {1,${width}}`, "g"),
      "\n",
    ),
  };
}
