import type { ManifestField } from "#tools/planning/drafts/types/ManifestField.ts";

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
