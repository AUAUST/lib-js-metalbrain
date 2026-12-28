import type { WordCapKind } from "#project/profile/types/WordCapKind.ts";
import type { WordCapMode } from "#project/profile/types/WordCapMode.ts";

/**
 * Word cap of each text kind, with the mode reporting an overrun.
 */
export interface WordCaps extends Readonly<Record<WordCapKind, number>> {
  readonly mode: WordCapMode;
}
