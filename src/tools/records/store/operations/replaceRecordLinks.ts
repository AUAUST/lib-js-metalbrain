import { isMap, type YAMLMap } from "yaml";

import { readRecordDocument } from "#tools/records/store/operations/readRecordDocument.ts";
import { readRecordGroups } from "#tools/records/store/operations/readRecordGroups.ts";
import { formatRecordDocument } from "#tools/records/store/utils/formatRecordDocument.ts";
import { replaceRelatedId } from "#tools/records/store/utils/replaceRelatedId.ts";
import type { Filesystem } from "#project/files";
import type { RecordKind } from "#tools/records/store/types";

function replaceWait(node: YAMLMap, from: string, to: string | undefined) {
  if (to === undefined || node.getIn(["wait", "on"]) !== from) {
    return false;
  }

  if (node.get("id") === to) {
    node.delete("wait");
  } else {
    node.setIn(["wait", "on"], to);
  }

  return true;
}

/**
 * Stages every `kind` entry linking to `from` linking to `to` instead, an entry
 * left linking to itself losing the link. Without `to`, relations to `from` go
 * and waits on it stay, showing they are due.
 */
export async function replaceRecordLinks(
  filesystem: Filesystem,
  kind: RecordKind,
  from: string,
  to?: string,
): Promise<void> {
  if (kind.related !== true && kind.waits === undefined) {
    return;
  }

  for (const { name } of await readRecordGroups(filesystem, kind)) {
    const {
      file,
      document,
      entries,
    } = await readRecordDocument(filesystem, kind, name);

    const changed = entries.items.filter(isMap).filter((node) => {
      const isRelated = replaceRelatedId(node, from, to);

      return replaceWait(node, from, to) || isRelated;
    });

    if (changed.length > 0) {
      await filesystem.write(file, formatRecordDocument(document));
    }
  }
}
