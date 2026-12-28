import type { WordCapFinding } from "#metalbrain/texts/types";

/**
 * The message reporting a word cap finding, asking to link or split rather
 * than truncate.
 */
export function formatWordCapFinding({
  subject,
  kind,
  words,
  cap,
}: WordCapFinding<string>): string {
  return `${subject}: ${words} words, over the ${kind} word cap of ${cap}. Link to where the detail lives or split it; never truncate decisions.`;
}
