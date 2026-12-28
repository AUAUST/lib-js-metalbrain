import type { DocumentReference } from "#instructions/form/types/DocumentReference.ts";
import type { ExtensionReference } from "#instructions/form/types/ExtensionReference.ts";
import type { File } from "#types";

/**
 * What a region tests: an active extension, a project file or an
 * installed document.
 */
export type DocumentCondition =
  | ({ readonly kind: "extension" } & ExtensionReference)
  | { readonly kind: "file"; readonly file: File }
  | ({ readonly kind: "document" } & DocumentReference);
