import { values } from "@auaust/toolkit/object";

import { readNeeds } from "#metalbrain/instructions/constants";
import { isDocumentReference } from "#metalbrain/instructions/form/utils/isDocumentReference.ts";
import type { DocumentHost } from "#metalbrain/instructions/form/ports";
import type {
  DocumentReading,
  DocumentReference,
  InstructionDocument,
} from "#metalbrain/instructions/form/types";
import type { ReadNeed } from "#metalbrain/instructions/types";

function rank(need: ReadNeed): number {
  return readNeeds.indexOf(need);
}

interface ReadDocument extends DocumentReading {
  readonly document: InstructionDocument;
}

/**
 * What readers of a document of `owner` read beyond it, by its slots, regions
 * always counting, each with the document it is: by its strongest need, never
 * above its carrier's.
 *
 * @throws {Error} A document is unknown.
 */
export function collectReadDocuments(
  body: InstructionDocument | DocumentReference,
  owner: string,
  host: Pick<DocumentHost, "findDocument">,
): readonly ReadDocument[] {
  const readings = new Map<string, ReadDocument>();
  const visited = new Set<string>();

  function resolve(
    document: InstructionDocument | DocumentReference,
    holder: string,
  ) {
    if (!isDocumentReference(document)) {
      return { document, holder };
    }

    const found = host.findDocument(document);

    if (found === undefined) {
      throw new Error(
        `Unknown document "${document.document}" of ${document.package}`,
      );
    }

    return { document: found, holder: document.package };
  }

  function collect(
    { document, holder }: ReturnType<typeof resolve>,
    under: ReadNeed,
  ) {
    const visit = `${under} ${holder} ${document.text}`;

    if (visited.has(visit)) {
      return;
    }

    visited.add(visit);

    for (const part of values(document.slots ?? {})) {
      if (part.kind === "place") {
        collect(resolve(part.document, holder), under);
      } else if (part.kind === "read") {
        const need = rank(part.need) > rank(under) ? part.need : under;

        for (const read of part.documents) {
          const found = resolve(read, holder);
          const { text } = found.document;
          const location = `${found.holder} ${text}`;
          const known = readings.get(location);

          if (known === undefined || rank(need) < rank(known.need)) {
            readings.set(location, {
              package: found.holder,
              text,
              need,
              document: found.document,
            });
          }

          collect(found, need);
        }
      }
    }
  }

  collect(resolve(body, owner), "always");

  return [...readings.values()];
}
