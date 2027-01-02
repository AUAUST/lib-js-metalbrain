import { metalbrainPackage } from "#instructions/constants";
import type { DocumentPart } from "#instructions/form/types";

/**
 * The slot deciding a region kept while the project plans.
 */
export function whenPlanning(): DocumentPart {
  return {
    kind: "condition",
    test: {
      kind: "extension",
      package: metalbrainPackage,
      name: "@auaust/metalbrain/planning",
    },
  };
}
