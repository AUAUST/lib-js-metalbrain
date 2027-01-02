import { splitSections } from "#foundation/markdown";
import {
  listSectionEntries,
  locateEntry,
  type SectionEntry,
} from "#tools/planning/contract";
import type { PartPlace } from "#tools/planning/drafts/types";

/**
 * The entries of the list at `place`, each range in `body`.
 */
export function listParts(
  body: string,
  { section, where }: PartPlace,
): readonly SectionEntry[] {
  const held = splitSections(body, 2).find(({ name }) => name === section);

  if (held === undefined) {
    return [];
  }

  return listSectionEntries(section, held.source)
    .filter((entry) => locateEntry(section, entry) === where)
    .map((entry) => {
      return {
        ...entry,
        start: entry.start + held.start,
        end: entry.end + held.start,
      };
    });
}
