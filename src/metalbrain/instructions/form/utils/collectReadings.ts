import { values } from "@auaust/toolkit/object";

import { readNeeds } from "#metalbrain/instructions/constants";
import { isDocumentReference } from "#metalbrain/instructions/form/utils/isDocumentReference.ts";
import type { DocumentHost } from "#metalbrain/instructions/form/ports";
import type {
  DocumentReference,
  InstructionDocument,
} from "#metalbrain/instructions/form/types";
import type {
  InstructionReadings,
  ReadNeed,
} from "#metalbrain/instructions/types";

function rank(need: ReadNeed): number {
  return readNeeds.indexOf(need);
}

/**
 * What the readers of a document read beyond it, by its slots, regions always
 * counting: each by its strongest need, never above its carrier's.
 *
 * @throws {Error} A document is unknown.
 */
export function collectReadings(
  body: InstructionDocument | DocumentReference,
  host: Pick<DocumentHost, "findDocument">,
): InstructionReadings {
  const readings: Record<string, ReadNeed> = {};
  const placed = new Set<string>();

  function resolve(document: InstructionDocument | DocumentReference) {
    const found = isDocumentReference(document)
      ? host.findDocument(document)
      : document;

    if (found === undefined) {
      throw new Error("A document read or placed is unknown");
    }

    return found;
  }

  function collect({ text, slots = {} }: InstructionDocument, under: ReadNeed) {
    const visit = `${under} ${text}`;

    if (placed.has(visit)) {
      return;
    }

    placed.add(visit);

    for (const part of values(slots)) {
      if (part.kind === "place") {
        collect(resolve(part.document), under);
      } else if (part.kind === "read") {
        const need = rank(part.need) > rank(under) ? part.need : under;

        for (const document of part.documents) {
          const found = resolve(document);
          const known = readings[found.text];

          if (known === undefined || rank(need) < rank(known)) {
            readings[found.text] = need;
          }

          collect(found, need);
        }
      }
    }
  }

  collect(resolve(body), "always");

  return readings;
}
