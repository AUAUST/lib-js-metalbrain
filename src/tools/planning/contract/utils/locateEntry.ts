import { chainSeparator } from "#tools/planning/contract/constants";
import type { SectionEntry } from "#tools/planning/contract/types";

/**
 * How agents name the list of `section` holding `entry`: the section, then the
 * heading it stands under.
 */
export function locateEntry(
  section: string,
  { group }: Pick<SectionEntry, "group">,
): string {
  return group === undefined || group === section
    ? section
    : `${section}${chainSeparator}${group}`;
}
