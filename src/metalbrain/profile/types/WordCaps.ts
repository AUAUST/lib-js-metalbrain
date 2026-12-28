import type { WordCapKind } from "#metalbrain/profile/types/WordCapKind.ts";
import type { WordCapMode } from "#metalbrain/profile/types/WordCapMode.ts";

/**
 * Word cap of each text kind, with the mode reporting an overrun.
 */
export interface WordCaps extends Readonly<Record<WordCapKind, number>> {
  readonly mode: WordCapMode;
}
