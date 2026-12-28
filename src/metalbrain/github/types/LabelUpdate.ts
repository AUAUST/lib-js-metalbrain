import type { NamedLabel } from "#metalbrain/github/types/NamedLabel.ts";

export interface LabelUpdate extends NamedLabel {
  readonly current: string;
}
