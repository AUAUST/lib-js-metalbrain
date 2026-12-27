import { map } from "@auaust/toolkit/array";
import { omit } from "@auaust/toolkit/object";

import { collectReadDocuments } from "#metalbrain/instructions/form/utils/collectReadDocuments.ts";
import type { DocumentReading } from "#metalbrain/instructions/form/types";

/**
 * What readers of a document of `owner` read beyond it, by its slots, regions
 * always counting: each by its strongest need, never above its carrier's.
 *
 * @throws {Error} A document is unknown.
 */
export function collectReadings(
  ...args: Parameters<typeof collectReadDocuments>
): readonly DocumentReading[] {
  return map(collectReadDocuments(...args), (read) => omit(read, "document"));
}
