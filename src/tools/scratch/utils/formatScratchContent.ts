import { formatBytes } from "#tools/scratch/utils/formatBytes.ts";
import type { ScratchContent } from "#tools/scratch/types";

/**
 * The size of a copy and how many entries it holds.
 */
export function formatScratchContent({
  bytes,
  entries,
}: ScratchContent): string {
  return `${formatBytes(bytes)}, ${entries} ${entries === 1 ? "entry" : "entries"}`;
}
