import { assemble } from "@auaust/toolkit/array";
import { getOwn } from "@auaust/toolkit/object";

import {
  countWords,
  listBlocks,
  type MarkdownBlock,
  type MarkdownItem,
} from "#foundation/markdown";
import {
  chainSeparator,
  disprovableSections,
  endingWordLimit,
  entrySectionLeadLimit,
  entrySections,
  entrySubsectionLeadLimit,
  entryWordLimit,
  sectionEntryLimit,
  sectionSizeRule,
  sectionWordLimit,
} from "#tools/planning/contract/constants";
import { listSectionEntries } from "#tools/planning/contract/utils/listSectionEntries.ts";
import type {
  IssueFinding,
  ParsedIssueBody,
  SectionEntry,
} from "#tools/planning/contract/types";

const subsectionDepth = 3;

function isEntries({ kind }: MarkdownBlock) {
  return kind === "list" || kind === "table";
}

interface EntryGroup {
  readonly heading: string | undefined;
  readonly depth: number;
  readonly blocks: MarkdownBlock[];
}

function splitGroups(blocks: readonly MarkdownBlock[]) {
  const groups: EntryGroup[] = [
    {
      heading: undefined,
      depth: 2,
      blocks: [],
    },
  ];

  for (const block of blocks) {
    if (block.kind === "heading" && block.depth >= subsectionDepth) {
      groups.push({
        heading: block.name,
        depth: block.depth,
        blocks: [],
      });
    } else {
      groups.at(-1)?.blocks.push(block);
    }
  }

  return groups;
}

function holdsEntry(groups: readonly EntryGroup[], index: number) {
  const depth = groups[index]?.depth ?? 0;

  for (const [offset, group] of groups.slice(index).entries()) {
    if (offset > 0 && group.depth <= depth) {
      return false;
    }

    if (group.blocks.some(isEntries)) {
      return true;
    }
  }

  return false;
}

function checkGroup(content: string, group: EntryGroup, entry: string) {
  const messages = new Set<string>();

  const limit = group.heading === undefined
    ? entrySectionLeadLimit
    : entrySubsectionLeadLimit;

  let entered = false;
  let lead = false;

  for (const block of group.blocks) {
    if (isEntries(block)) {
      entered = true;
    } else if (block.kind === "paragraph" && entered) {
      messages.add(
        `holds prose after its first entry: make it an entry, ${entry}, or indent it under the entry it belongs to.`,
      );
    } else if (block.kind === "paragraph" && lead) {
      messages.add(
        `holds more than one paragraph before its first entry: keep one lead paragraph and make the rest entries, each ${entry}.`,
      );
    } else if (block.kind === "paragraph") {
      lead = true;

      const length = [...content.slice(block.start, block.end)].length;

      if (length > limit) {
        messages.add(
          `opens with a lead of ${length} characters, over ${limit}: cut it to general grounding and move what it settles into entries, each ${entry}.`,
        );
      }
    } else if (block.kind !== "code") {
      messages.add(
        `holds a block other than a list, a table, a lead paragraph or a code block: rewrite it as entries, each ${entry}.`,
      );
    }
  }

  return messages;
}

const entryMarkerPattern = /^(?:[-*+]|\d+[.)])\s+/;

function countEntryWords(content: string, { start, end, items }: MarkdownItem) {
  let text = "";
  let from = start;

  for (const nested of items) {
    text += content.slice(from, nested.start);
    from = nested.end;
  }

  text += content.slice(from, end);

  return countWords(text.replace(entryMarkerPattern, "").replaceAll("|", " "));
}

function checkEntryWords(
  content: string,
  items: readonly MarkdownItem[],
  entry: string,
  findings: ReadonlyMap<number, number>,
  numbers: ReadonlyMap<number, number | undefined>,
  path = "",
): string[] {
  return items.flatMap((item, index) => {
    const label = `${path}${numbers.get(item.start) ?? index + 1}`;

    const words = (
      countEntryWords(content, item) - (findings.get(item.start) ?? 0)
    );

    const own = words > entryWordLimit
      ? [
          `entry ${label} runs ${words} words, over ${entryWordLimit}: trim its verbosity first, then split what remains into separate entries, each ${entry}.`,
        ]
      : [];

    return [
      ...own,
      ...checkEntryWords(
        content,
        item.items,
        entry,
        findings,
        numbers,
        `${label}.`,
      ),
    ];
  });
}

function checkEnding(
  name: string,
  { text, ending }: SectionEntry,
  label: number,
) {
  if (ending?.kind === "invalid") {
    const own = disprovableSections.has(name)
      ? "`~~<text>~~ <finding>`"
      : "`~~Dropped because <why>~~`";

    return `entry ${label} is struck in no known form: write \`~~Moved to <part>~~\`, \`~~Merged into <part>~~\` or ${own}.`;
  }

  if (ending === undefined) {
    return;
  }

  const words = countWords(ending.kind === "note" ? text : ending.finding);

  return words > endingWordLimit
    ? `entry ${label} holds a ${ending.kind === "note" ? "note" : "finding"} of ${words} words, over ${endingWordLimit}: trim it.`
    : undefined;
}

function checkSize(
  name: string,
  content: string,
  blocks: readonly MarkdownBlock[],
  entry: string,
): IssueFinding[] {
  const items = blocks.flatMap((block) => {
    return "items" in block ? block.items : [];
  });

  const endings = listSectionEntries(name, content);

  const ended = endings.filter(({ ending }) => {
    return ending?.kind === "note" || ending?.kind === "disproven";
  });

  const findings = new Map(
    endings.flatMap(({ start, ending }) => {
      return ending?.kind === "disproven"
        ? [[start, countWords(ending.finding)] as const]
        : [];
    }),
  );

  const numbers = new Map(endings.map(({ start, number }) => [start, number]));

  const live = items.length - ended.length;

  const words = ended.reduce((total, { start, end }) => {
    return total - countWords(content.slice(start, end));
  }, countWords(content));

  const entrySized = assemble(
    endings
      .map((entry, index) => {
        return checkEnding(name, entry, entry.number ?? index + 1);
      })
      .filter((message) => message !== undefined),
    checkEntryWords(content, items, entry, findings, numbers),
  );

  const sectionSized = assemble(
    live > sectionEntryLimit && [
      `holds ${live} entries, over ${sectionEntryLimit}: move each entry only some sub-issues need into the leaves needing it.`,
    ],
    words > sectionWordLimit && [
      `runs ${words} words, over ${sectionWordLimit}: trim its entries' verbosity first, then move each entry only some sub-issues need into the leaves needing it.`,
    ],
  );

  return [
    ...entrySized.map((message) => {
      return { rule: "entry-size", message: `**${name}** ${message}` };
    }),
    ...sectionSized.map((message) => {
      return { rule: sectionSizeRule, message: `**${name}** ${message}` };
    }),
  ];
}

export function checkEntrySections({
  sections,
}: Pick<ParsedIssueBody, "sections">): IssueFinding[] {
  return sections.flatMap(({ name, content }) => {
    const entry = getOwn(entrySections, name);

    if (entry === undefined || content === "") {
      return [];
    }

    const blocks = listBlocks(content);
    const groups = splitGroups(blocks);

    const sized = checkSize(name, content, blocks, entry);

    const formatted = groups.flatMap((group, index) => {
      const where = group.heading === undefined
        ? `**${name}**`
        : `**${name}**${chainSeparator}${group.heading}`;

      const messages = [...checkGroup(content, group, entry)];

      if (group.heading !== undefined && !holdsEntry(groups, index)) {
        messages.push(
          `holds no entry: add its entries, each ${entry}, or remove the heading.`,
        );
      } else if (groups.length === 1 && !holdsEntry(groups, index)) {
        messages.push(
          `holds no entry: rewrite it as a list, each item ${entry}.`,
        );
      }

      return messages.map((message) => {
        return { rule: "entry-format", message: `${where} ${message}` };
      });
    });

    return [...formatted, ...sized];
  });
}
