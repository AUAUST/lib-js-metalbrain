import type { LabelUpdate } from "#metalbrain/github/types/LabelUpdate.ts";
import type { NamedLabel } from "#metalbrain/github/types/NamedLabel.ts";

export interface LabelDiff {
  readonly create: readonly NamedLabel[];
  readonly update: readonly LabelUpdate[];
  readonly extra: readonly string[];
}
