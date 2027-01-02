import { listBlocks } from "#foundation/markdown";
import {
  disprovableSections,
  droppableSections,
} from "#tools/planning/contract/constants";
import type { SectionEntry } from "#tools/planning/contract/types";

const markerPattern = /^(?:[-*+]|(\d+)[.)])\s+/;
const notePattern = /^~~(?:(?:Moved to|Merged into)|(Dropped because))\s+[^~]*[^~\s]~~$/;
const disprovenPattern = /^~~(?=\S)(?:(?!~~).)*\S~~(?:\s+(.+))?$/s;

function readEnding(section: string, text: string): SectionEntry["ending"] {
  if (!text.startsWith("~~")) {
    return;
  }

  const note = notePattern.exec(text);

  if (note !== null) {
    return note[1] === undefined || droppableSections.has(section)
      ? { kind: "note" }
      : { kind: "invalid" };
  }

  const finding = disprovenPattern.exec(text)?.[1];

  return finding !== undefined && disprovableSections.has(section)
    ? { kind: "disproven", finding }
    : { kind: "invalid" };
}

/**
 * The top-level entries of `content`, the text of the section named `section`.
 */
export function listSectionEntries(
  section: string,
  content: string,
): SectionEntry[] {
  const entries: SectionEntry[] = [];

  let group: string | undefined;

  for (const block of listBlocks(content)) {
    if (block.kind === "heading") {
      group = block.name;
    }

    let number: number | undefined;

    for (const { start, end } of block.kind === "list" ? block.items : []) {
      const source = content.slice(start, end).trim();
      const digits = markerPattern.exec(source)?.[1];

      if (number !== undefined) {
        number += 1;
      } else if (digits !== undefined) {
        number = Number(digits);
      }

      const text = source.replace(markerPattern, "");

      entries.push({
        group,
        number,
        start,
        end,
        text,
        ending: readEnding(section, text),
      });
    }
  }

  return entries;
}
