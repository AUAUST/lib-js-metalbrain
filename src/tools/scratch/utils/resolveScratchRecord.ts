import { createHash } from "node:crypto";

import { resolveWithin } from "#foundation/filesystem";
import { scratchRecordSuffix } from "#tools/scratch/constants";
import type { Directory, File } from "#types";

/**
 * The record of the scratch copy `id` under the stats directory `directory`,
 * named by a digest so that only whom the creator gave the ID can find it.
 */
export function resolveScratchRecord(
  directory: Directory,
  session: string,
  id: string,
): File {
  const digest = createHash("sha256").update(id).digest("hex").slice(0, 16);

  return resolveWithin(directory, session, `${digest}${scratchRecordSuffix}`);
}
