import { freeze } from "@auaust/toolkit/object";

import { backlog } from "#tools/records/backlog/constants";
import { logKinds } from "#tools/records/logs/constants";
import { recordFileExtension } from "#tools/records/store/constants";
import type { RecordKind } from "#tools/records/store";
import type { Globs } from "#types";

export const recordKinds = freeze([
  backlog,
  ...logKinds,
] as const) satisfies readonly RecordKind[];

/**
 * Globs of every agent record file.
 */
export const recordFiles = freeze(
  recordKinds.map(({ location }) => {
    return "directory" in location
      ? `${location.directory}/*${recordFileExtension}`
      : location.file;
  }),
) satisfies Globs;
