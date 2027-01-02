import { isString } from "@auaust/toolkit";

import { metalbrainPackage } from "#instructions/constants";
import type {
  DocumentPart,
  InstructionDocument,
} from "#instructions/form/types";
import type { ReadNeed } from "#instructions/types";

/**
 * The slot of a document its readers read by `need`: one metalbrain publishes,
 * by name, or a text only they read.
 */
export function consultDocument(
  document: string | InstructionDocument,
  need: ReadNeed,
): DocumentPart {
  return {
    kind: "read",
    need,
    documents: [
      isString(document) ? { package: metalbrainPackage, document } : document,
    ],
  };
}
