import { listBlocks, splitSections, stripComments } from "#foundation/markdown";
import {
  checkEntrySections,
  locateEntry,
  parseIssueBody,
  type IssueContract,
} from "#tools/planning/contract";
import { sectionSizeRule } from "#tools/planning/contract/constants";
import { insertSection } from "#tools/planning/drafts/utils/insertSection.ts";
import { listParts } from "#tools/planning/drafts/utils/listParts.ts";
import { renderPart } from "#tools/planning/drafts/utils/renderPart.ts";
import type { OpenedDraft, PartPlace } from "#tools/planning/drafts/types";

function insertFirst(body: string, place: PartPlace, text: string) {
  const held = splitSections(body, 2).find(({ name }) => {
    return name === place.section;
  });

  const blocks = listBlocks(held?.source ?? "");

  const opening = blocks.findIndex((block) => {
    return (
      block.kind === "heading" &&
      locateEntry(place.section, { group: block.name }) === place.where
    );
  });

  const heading = blocks[opening];

  if (held === undefined || heading === undefined) {
    throw new Error(
      `No heading ${place.where}: add it in the draft's file first`,
    );
  }

  const closing = blocks.slice(opening + 1).find(({ kind }) => {
    return kind === "heading";
  });

  const until = closing?.start ?? held.source.length;

  if (
    blocks.some(({ kind, start }) => {
      return kind === "table" && start > heading.start && start < until;
    })
  ) {
    throw new Error(
      `${place.where} holds a table: add its row in the draft's file`,
    );
  }

  const lead = stripComments(held.source.slice(heading.end, until)).trim();

  return [
    body.slice(0, held.start + heading.end),
    lead,
    text,
    body.slice(held.start + until).trimStart(),
  ]
    .filter((part) => part !== "")
    .join("\n\n");
}

function findOverflow(body: string, section: string) {
  return checkEntrySections(parseIssueBody(body)).find(({ rule, message }) => {
    return rule === sectionSizeRule && message.startsWith(`**${section}**`);
  });
}

/**
 * Adds `text` last to the list at `place` of `draft`, its section created where
 * `contract` orders it, and gives its number.
 *
 * @throws {Error} When it is over its cap, or takes the section over its own.
 */
export function appendPart(
  draft: OpenedDraft,
  contract: IssueContract | undefined,
  place: PartPlace,
  text: string,
): number {
  const { body, stem } = draft;
  const { section, where } = place;

  const parts = listParts(body, place);

  const last = parts.at(-1);

  if (last !== undefined && last.number === undefined) {
    throw new Error(
      `${where} of ${stem} lists its entries without numbers: number them in the draft's file first`,
    );
  }

  if (contract?.sections.includes(section) !== true) {
    throw new Error(`The type of ${stem} takes no ${section}`);
  }

  const number = (last?.number ?? 0) + 1;

  const source = renderPart(place, number, text);

  const exists = splitSections(body, 2).some(({ name }) => name === section);

  if (last !== undefined) {
    const previous = parts.at(-2);

    const loose = (
      previous === undefined ||
      /\n\s*\n/.test(body.slice(previous.end, last.start))
    );

    draft.body = `${body.slice(0, last.end).trimEnd()}${loose ? "\n\n" : "\n"}${source}${body.slice(last.end)}`;
  } else if (exists || place.group !== undefined) {
    draft.body = insertFirst(body, place, source);
  } else {
    draft.body = insertSection(body, section, source, contract.sections);
  }

  const overflow = findOverflow(draft.body, section);

  if (overflow !== undefined && findOverflow(body, section) === undefined) {
    throw new Error(`${stem}: ${overflow.message}`);
  }

  return number;
}
