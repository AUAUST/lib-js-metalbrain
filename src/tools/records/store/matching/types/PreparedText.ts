import type { TextWord } from "#tools/records/store/matching/types/TextWord.ts";

export interface PreparedText {
  readonly source: string;
  readonly text: string;
  readonly words: readonly TextWord[];
}
