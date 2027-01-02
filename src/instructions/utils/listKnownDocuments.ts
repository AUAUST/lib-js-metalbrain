import { getBuiltInOrigin, listBuiltInDocuments } from "#instructions/builtins";
import { metalbrainPackage } from "#instructions/constants";
import type { PublishedDocument } from "#instructions/types";

/**
 * Every document definitions may name: metalbrain's own, installed at `root`,
 * then those `published` by other packages.
 */
export function listKnownDocuments(
  published: readonly PublishedDocument[],
  root: URL,
): readonly PublishedDocument[] {
  const origin = getBuiltInOrigin(root);

  return [
    ...listBuiltInDocuments().map(({ name, formerNames = [], text, slots }) => {
      return {
        package: metalbrainPackage,
        origin,
        names: [name, ...formerNames],
        document: { text, slots },
      };
    }),
    ...published,
  ];
}
