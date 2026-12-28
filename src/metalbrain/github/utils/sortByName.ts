import { sort } from "@auaust/toolkit/array";

import { compareText } from "#metalbrain/github/utils/compareText.ts";

export function sortByName<Item extends { readonly name: string }>(
  items: Item[],
): Item[] {
  return sort(items, (a, b) => compareText(a.name, b.name));
}
