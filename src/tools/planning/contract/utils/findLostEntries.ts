import { listNumberedEntries } from "#tools/planning/contract/utils/listNumberedEntries.ts";
import type { SectionEntry } from "#tools/planning/contract/types";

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

  return (
    kept.ending?.kind !== "note" &&
    (published.ending?.kind === "note" || others.has(kept.text))
  );
}

/**
 * One message per numbered entry of the `published` body whose number the `next`
 * one no longer holds, without the note its removal leaves.
 */
export function findLostEntries(published: string, next: string): string[] {
  const before = listNumberedEntries(published);
  const after = listNumberedEntries(next);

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
