import { splitSections } from "#foundation/markdown";
import { entrySections } from "#tools/planning/contract/constants";
import { listSectionEntries } from "#tools/planning/contract/utils/listSectionEntries.ts";
import { locateEntry } from "#tools/planning/contract/utils/locateEntry.ts";
import type { SectionEntry } from "#tools/planning/contract/types";

/**
 * The numbered entries of `body` whose number lasts, each under the list and
 * number citing it, such as `Decisions 3`.
 */
export function listNumberedEntries(
  body: string,
): ReadonlyMap<
  string,
  { readonly where: string; readonly entry: SectionEntry }
> {
  return new Map(
    splitSections(body, 2).flatMap(({ name = "", source }) => {
      return name in entrySections
        ? listSectionEntries(name, source)
            .filter((entry) => entry.number !== undefined)
            .map((entry) => {
              const where = locateEntry(name, entry);

              return [`${where} ${entry.number}`, { where, entry }] as const;
            })
        : [];
    }),
  );
}
