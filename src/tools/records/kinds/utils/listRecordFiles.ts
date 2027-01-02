import { recordFileExtension } from "#tools/records/store/constants";
import type { RecordKind } from "#tools/records/store";
import type { Globs } from "#types";

/**
 * Globs of the files holding the entries of `kinds`.
 */
export function listRecordFiles(
  kinds: readonly Pick<RecordKind, "location">[],
): Globs {
  return kinds.map(({ location }) => {
    return "directory" in location
      ? `${location.directory}/*${recordFileExtension}`
      : location.file;
  });
}
