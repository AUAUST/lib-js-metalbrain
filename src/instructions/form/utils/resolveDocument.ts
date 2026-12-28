import { isDocumentReference } from "#instructions/form/utils/isDocumentReference.ts";
import type { DocumentHost } from "#instructions/form/ports";
import type {
  DocumentReference,
  InstructionDocument,
} from "#instructions/form/types";

/**
 * The document one of `owner` names or defines, with the package holding it.
 *
 * @throws {Error} Its package publishes none of the name.
 */
export function resolveDocument(
  named: InstructionDocument | DocumentReference,
  owner: string,
  host: Pick<DocumentHost, "findDocument">,
): { readonly document: InstructionDocument; readonly holder: string } {
  if (!isDocumentReference(named)) {
    return { document: named, holder: owner };
  }

  const document = host.findDocument(named);

  if (document === undefined) {
    throw new Error(`Unknown document "${named.document}" of ${named.package}`);
  }

  return { document, holder: named.package };
}
