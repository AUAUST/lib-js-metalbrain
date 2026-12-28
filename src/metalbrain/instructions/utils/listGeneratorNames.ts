import { isArray, isPlainObject, isString } from "@auaust/toolkit";
import { filterMap } from "@auaust/toolkit/array";

// @debt a contribution format too new to show names leaves its generated rules unknown, so the word caps count them as the project's own
/**
 * The names of the rule generators `contribution` states, in whatever version it
 * is written; none where it names them in no known way.
 */
export function listGeneratorNames(contribution: unknown): readonly string[] {
  const entries = isPlainObject(contribution)
    ? contribution["entries"]
    : contribution;

  if (!isArray(entries)) {
    return [];
  }

  return filterMap(entries, (entry: unknown) => {
    return isPlainObject(entry) && isString(entry["name"])
      ? entry["name"]
      : undefined;
  });
}
