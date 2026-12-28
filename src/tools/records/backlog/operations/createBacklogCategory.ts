import { backlog } from "#tools/records/backlog/constants";
import { createRecordGroup } from "#tools/records/store";
import type { Filesystem } from "#project/files";
import type { DisclosurePolicy } from "#project/texts";
import type { File } from "#types";

/**
 * Stages the backlog category `name` with `purpose` and no entries, as
 * `createRecordGroup` does.
 *
 * @throws {Error} When `createRecordGroup` refuses it.
 */
export async function createBacklogCategory(
  filesystem: Filesystem,
  name: string,
  purpose: string,
  disclosure: DisclosurePolicy,
): Promise<File> {
  return createRecordGroup(filesystem, backlog, name, purpose, disclosure);
}
