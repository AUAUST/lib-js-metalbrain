import { assemble } from "@auaust/toolkit/array";

import { splitSections } from "#foundation/markdown";
import {
  chainSeparator,
  entrySections,
} from "#tools/planning/contract/constants";
import { listSectionEntries } from "#tools/planning/contract/utils/listSectionEntries.ts";
import type { SectionEntry } from "#tools/planning/contract/types";

function listNumbered(body: string) {
  return new Map(
    splitSections(body, 2).flatMap(({ name = "", source }) => {
      return name in entrySections
        ? listSectionEntries(name, source)
            .filter((entry) => entry.number !== undefined)
            .map((entry) => {
              const group = entry.group === name ? undefined : entry.group;

              const where = assemble(
                [name],
                group !== undefined && [group],
              ).join(chainSeparator);

              return [`${where} ${entry.number}`, { where, entry }] as const;
            })
        : [];
    }),
  );
}

function isLost(
  published: SectionEntry,
  kept: SectionEntry | undefined,
  others: ReadonlySet<string>,
) {
  if (kept === undefined) {
    return true;
  }

  if (kept.text === published.text) {
    return false;
  }

  return published.ending?.kind === "note"
    ? kept.ending?.kind !== "note"
    : others.has(kept.text);
}

/**
 * One message per numbered entry of the `published` body whose number the `next`
 * one no longer holds, without the note its removal leaves.
 */
export function findLostEntries(published: string, next: string): string[] {
  const before = listNumbered(published);
  const after = listNumbered(next);

  const texts = new Set([...before.values()].map(({ entry }) => entry.text));

  const nextTexts = new Set([...after.values()].map(({ entry }) => entry.text));

  const lost = [...before].filter(([key, { entry }]) => {
    return isLost(entry, after.get(key)?.entry, texts);
  });

  const removed = lost.filter(([, { entry }]) => !nextTexts.has(entry.text));

  return (removed.length > 0 ? removed : lost).map(([, { where, entry }]) => {
    return `**${where}** lost its published entry ${entry.number}: put it back under that number, or leave a struck note there, such as \`~~Moved to <part>~~\` or \`~~Merged into <part>~~\`, new entries going last.`;
  });
}
