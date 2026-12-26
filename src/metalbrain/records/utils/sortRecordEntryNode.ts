import { isScalar, type YAMLMap } from "yaml";

import { listRecordKeys } from "#metalbrain/records/utils/listRecordKeys.ts";
import type { RecordKind } from "#metalbrain/records/types";

/**
 * Sorts the pairs of an entry `node` in the order `kind` writes them, as
 * `orderRecordEntry` orders an entry's keys, keys the kind lacks as they were.
 */
export function sortRecordEntryNode(kind: RecordKind, node: YAMLMap): void {
  const declared = listRecordKeys(kind);

  function rank(key: unknown): number {
    const position = declared.indexOf(String(isScalar(key) ? key.value : key));

    return position === -1 ? declared.length : position;
  }

  node.items.sort((first, second) => rank(first.key) - rank(second.key));
}
