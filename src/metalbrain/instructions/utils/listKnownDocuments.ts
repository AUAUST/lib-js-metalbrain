import { builtInDocuments } from "#metalbrain/instructions/builtins";
import { metalbrainPackage } from "#metalbrain/instructions/constants";
import type { PublishedDocument } from "#metalbrain/instructions/types";

/**
 * Every document definitions may name: metalbrain's own, shipped at `origin`,
 * then those `published` by other packages.
 */
export function listKnownDocuments(
  published: readonly PublishedDocument[],
  origin: URL,
): readonly PublishedDocument[] {
  return [
    ...builtInDocuments.map(({ name, formerNames = [], text, slots }) => {
      return {
        package: metalbrainPackage,
        origin,
        names: [name, ...formerNames],
        document: { text, slots },
        hasMarkers: true,
      };
    }),
    ...published,
  ];
}
