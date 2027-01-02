import { metalbrainPackage } from "#instructions/constants";
import type { DocumentPart } from "#instructions/form/types";

/**
 * The slot taking the text of a `document` metalbrain publishes, by name.
 */
export function placeDocument(document: string): DocumentPart {
  return {
    kind: "place",
    document: { package: metalbrainPackage, document },
  };
}
