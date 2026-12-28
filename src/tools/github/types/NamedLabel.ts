import type { DeclaredLabel } from "#tools/github/types/DeclaredLabel.ts";

export interface NamedLabel extends DeclaredLabel {
  readonly name: string;
}
