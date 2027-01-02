import { isString } from "@auaust/toolkit";

import { readRecordGroups } from "#tools/records/store/operations/readRecordGroups.ts";
import type { Filesystem } from "#project/files";
import type { RecordKind } from "#tools/records/store/types";

/**
 * Every entry ID the parsable group files of `kinds` hold, valid or not.
 */
export async function listRecordIds(
  filesystem: Filesystem,
  kinds: readonly RecordKind[],
): Promise<Set<string>> {
  const ids = new Set<string>();

  const groups = await Promise.all(
    kinds.map(async (kind) => readRecordGroups(filesystem, kind)),
  );

  for (const group of groups.flat()) {
    if (group.kind === "invalid") {
      continue;
    }

    for (const { loose } of group.entries) {
      if (isString(loose.id)) {
        ids.add(loose.id);
      }
    }
  }

  return ids;
}
