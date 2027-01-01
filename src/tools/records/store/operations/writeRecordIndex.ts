import { readRecordGroups } from "#tools/records/store/operations/readRecordGroups.ts";
import { formatRecordIndex } from "#tools/records/store/utils/formatRecordIndex.ts";
import { resolveRecordIndex } from "#tools/records/store/utils/resolveRecordIndex.ts";
import type { Filesystem } from "#project/files";
import type { RecordKind } from "#tools/records/store/types";
import type { File } from "#types";

/**
 * Stages the generated `index.yml` of `kind`: each group's name, `purpose`
 * and entry IDs, in name order, so a lookup reads one file; a kind keeping
 * one file has none.
 *
 * @returns The index file, `undefined` for a kind keeping one file.
 */
export async function writeRecordIndex(
  filesystem: Filesystem,
  kind: RecordKind,
): Promise<File | undefined> {
  const file = resolveRecordIndex(kind);

  if (file === undefined) {
    return;
  }

  const groups = await readRecordGroups(filesystem, kind);

  await filesystem.write(file, formatRecordIndex(kind, groups));

  return file;
}
