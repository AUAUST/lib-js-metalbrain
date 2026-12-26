import { isArray, isString } from "@auaust/toolkit";

import { sortRecordEntryNode } from "#metalbrain/records/utils/sortRecordEntryNode.ts";
import type { FoundRecord, RecordKind } from "#metalbrain/records/types";

/**
 * Adds `ids` to those the `found` entry names as related, its own left out.
 */
export function addRelatedIds(
  kind: RecordKind,
  { id, node, document, entry }: FoundRecord,
  ids: readonly string[],
): void {
  const named = isArray(entry.related) ? entry.related.filter(isString) : [];

  const all = new Set([...named, ...ids]);

  all.delete(id);

  if (all.size <= named.length) {
    return;
  }

  node.set("related", document.createNode([...all]));

  sortRecordEntryNode(kind, node);
}
