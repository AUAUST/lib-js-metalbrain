import type { CitationPolicy } from "#metalbrain/texts";

/**
 * A citation policy finding every path citable.
 */
export const citeAnything: CitationPolicy = {
  lastingOption: "`citations.lasting`",
  findUncitablePaths: () => Promise.resolve([]),
  findUncitableCitations: () => Promise.resolve([]),
  isLasting: () => Promise.resolve(false),
};
