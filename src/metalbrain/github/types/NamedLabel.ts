import type { DeclaredLabel } from "#metalbrain/github/types/DeclaredLabel.ts";

export interface NamedLabel extends DeclaredLabel {
  readonly name: string;
}
