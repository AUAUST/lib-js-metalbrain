import type { DeclaredLabel } from "#metalbrain/github";

export interface NamedLabel extends DeclaredLabel {
  readonly name: string;
}
