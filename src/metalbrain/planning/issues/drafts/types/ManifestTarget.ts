import type { ManifestField } from "#metalbrain/planning/issues/drafts/types/ManifestField.ts";

export interface ManifestTarget {
  readonly repository: string;
  /**
   * `undefined` when the snapshot withholds them.
   */
  readonly labels: readonly string[] | undefined;
  readonly types: readonly {
    readonly name: string;
    readonly nodeId: string;
    readonly fields: readonly ManifestField[];
  }[];
}
