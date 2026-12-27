import type { ListJoin } from "#metalbrain/instructions/form/types";

/**
 * Items as they read together.
 *
 * @throws {Error} Several state no join.
 */
export function joinItems(
  items: readonly string[],
  join: ListJoin | undefined,
): string {
  if (items.length < 2) {
    return items.join("");
  }

  if (join === undefined) {
    throw new Error("holds several items without a join");
  }

  return join === "lines"
    ? items.join("\n")
    : new Intl.ListFormat("en", {
        type: join === "and" ? "conjunction" : "disjunction",
      }).format(items);
}
