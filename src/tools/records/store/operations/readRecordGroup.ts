import { parseRecordGroup } from "#tools/records/store/utils/parseRecordGroup.ts";
import { resolveRecordFile } from "#tools/records/store/utils/resolveRecordFile.ts";
import type { Filesystem } from "#project/files";
import type { RecordKind } from "#tools/records/store/types";

/**
 * The `kind` group `name`, its file read through the kind's schema as
 * `parseRecordGroup` reads it; `undefined` when the file is missing.
 */
export async function readRecordGroup(
  filesystem: Filesystem,
  kind: RecordKind,
  name: string,
) {
  const file = resolveRecordFile(kind, name);

  const content = await filesystem.read(file);

  if (content !== undefined) {
    return {
      file,
      name,
      ...parseRecordGroup(kind, content),
    };
  }
}
