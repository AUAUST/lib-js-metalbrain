import {
  recordFileExtension,
  recordIndexName,
} from "#tools/records/store/constants";
import type { RecordKind } from "#tools/records/store/types";
import type { File } from "#types";

/**
 * The generated index file of `kind`, `undefined` for a kind keeping one
 * file, which has none.
 */
export function resolveRecordIndex({ location }: RecordKind): File | undefined {
  return "directory" in location
    ? `${location.directory}/${recordIndexName}${recordFileExtension}`
    : undefined;
}
