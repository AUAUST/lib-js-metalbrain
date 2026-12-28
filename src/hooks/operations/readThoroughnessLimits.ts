import { thoroughnessLimitsFile } from "#hooks/constants";
import { readShippedJson } from "#hooks/operations/readShippedJson.ts";
import { parseThoroughnessLimits } from "#hooks/utils/parseThoroughnessLimits.ts";
import type { ThoroughnessLimits } from "#hooks/types";

/**
 * Reads the thoroughness limits the package ships, failing when they do not
 * match their schema.
 */
export async function readThoroughnessLimits(): Promise<ThoroughnessLimits> {
  return parseThoroughnessLimits(await readShippedJson(thoroughnessLimitsFile));
}
