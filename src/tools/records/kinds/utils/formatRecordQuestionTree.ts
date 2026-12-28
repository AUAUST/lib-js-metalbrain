import type { TreeEntry } from "@auaust/extendo/reports";

import { formatBacklogEntryTitle } from "#tools/records/backlog";
import { createRecordTree } from "#tools/records/kinds/utils/createRecordTree.ts";
import { readRecordId } from "#tools/records/kinds/utils/readRecordId.ts";
import type { SearchedRecord } from "#tools/records/store";

/**
 * The tree of those of `records` waiting on answers, each under its title with
 * the questions it awaits.
 */
export function formatRecordQuestionTree(
  records: readonly SearchedRecord[],
): TreeEntry {
  return createRecordTree(
    records.filter(({ wait }) => wait?.questions !== undefined),
    (_kind, record) => {
      return {
        tag: readRecordId(record),
        label: formatBacklogEntryTitle(record),
        fields: [
          {
            name: "questions",
            value: { items: [...(record.wait?.questions ?? [])] },
            role: "content",
          },
        ],
        children: [],
      };
    },
  );
}
