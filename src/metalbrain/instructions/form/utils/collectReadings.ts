import { values } from "@auaust/toolkit/object";

import { readNeeds } from "#metalbrain/instructions/constants";
import { listNamedDocuments } from "#metalbrain/instructions/form/utils/listNamedDocuments.ts";
import { resolveDocument } from "#metalbrain/instructions/form/utils/resolveDocument.ts";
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

/**
 * What readers of a document of `owner` read beyond it, by its slots, regions
 * always counting: each by its strongest need, never above its carrier's, one
 * text filled in two ways counting twice.
 *
 * @throws {Error} A document is unknown.
 */
export function collectReadings(
  body: InstructionDocument | DocumentReference,
  owner: string,
  host: Pick<DocumentHost, "findDocument">,
): readonly DocumentReading[] {
  const readings = new Map<string, DocumentReading>();
  const visited = new Set<string>();

  function collect(
    { document, holder }: ReturnType<typeof resolveDocument>,
    under: ReadNeed,
  ) {
    const visit = JSON.stringify([under, holder, document]);

    if (visited.has(visit)) {
      return;
    }

    visited.add(visit);

    for (const part of values(document.slots ?? {})) {
      const need = part.kind === "read" && rank(part.need) > rank(under)
        ? part.need
        : under;

      for (const named of listNamedDocuments(part)) {
        const found = resolveDocument(named, holder, host);

        if (part.kind === "read") {
          const location = JSON.stringify([found.holder, found.document]);
          const known = readings.get(location);

          if (known === undefined || rank(need) < rank(known.need)) {
            readings.set(location, {
              package: found.holder,
              text: found.document.text,
              need,
              document: found.document,
            });
          }
        }

        collect(found, need);
      }
    }
  }

  collect(resolveDocument(body, owner, host), "always");

  return [...readings.values()];
}
