import type { YAMLMap } from "yaml";

import type { RecordDocument } from "#tools/records/store/types/RecordDocument.ts";

/**
 * An entry in the editable document of its group file.
 */
export interface FoundRecord extends RecordDocument {
  readonly id: string;
  /**
   * Its position in `entries`.
   */
  readonly position: number;
  readonly node: YAMLMap;
  /**
   * The entry as the file holds it.
   */
  readonly entry: Readonly<Record<string, unknown>>;
}
