import type { TreeEntry } from "@auaust/extendo/reports";

import { formatBacklogEntryTitle } from "#metalbrain/backlog";
import { createRecordTree } from "#metalbrain/kinds/utils/createRecordTree.ts";
import { readRecordId } from "#metalbrain/kinds/utils/readRecordId.ts";
import type { SearchedRecord } from "#metalbrain/records";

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
