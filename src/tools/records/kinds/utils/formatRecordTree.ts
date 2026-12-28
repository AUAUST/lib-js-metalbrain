import type { TreeEntry } from "@auaust/extendo/reports";

import { createRecordTree } from "#tools/records/kinds/utils/createRecordTree.ts";
import { formatRecordText } from "#tools/records/kinds/utils/formatRecordText.ts";
import { readRecordId } from "#tools/records/kinds/utils/readRecordId.ts";
import type { SearchedRecord } from "#tools/records/store";

/**
 * The tree of `records` as `createRecordTree` makes it, every entry tagged by
 * its ID, its text as `formatRecordText` makes it without its category.
 */
export function formatRecordTree(
  records: readonly SearchedRecord[],
): TreeEntry {
  return createRecordTree(records, (kind, record) => {
    return {
      tag: readRecordId(record),
      label: formatRecordText(kind, record, { category: false }),
      children: [],
    };
  });
}
