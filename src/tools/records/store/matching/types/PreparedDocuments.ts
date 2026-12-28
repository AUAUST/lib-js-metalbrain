import type { DocumentField } from "#tools/records/store/matching/types/DocumentField.ts";
import type { PreparedText } from "#tools/records/store/matching/types/PreparedText.ts";

export interface PreparedDocuments<Document> {
  readonly documents: readonly Document[];
  readonly fields: readonly DocumentField<Document>[];
  readonly texts: readonly (readonly PreparedText[])[];
}
