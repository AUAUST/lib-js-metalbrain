import { stringify } from "yaml";

import type { RecordGroup, RecordKind } from "#tools/records/store/types";

/**
 * The content of the generated index of `kind`, whose groups are `groups`: each
 * one's name, `purpose` and entry IDs, in their order.
 */
export function formatRecordIndex(
  kind: RecordKind,
  groups: readonly RecordGroup[],
): string {
  const index = Object.fromEntries(
    groups.map((group) => {
      if (group.kind === "invalid") {
        return [group.name, { entries: [] }];
      }

      const ids = group.entries.flatMap(({ loose }) => {
        return loose.id ?? [];
      });

      return [
        group.name,
        {
          purpose: group.purpose,
          entries: ids,
        },
      ];
    }),
  );

  return `# Generated from the ${kind.name} files by every ${kind.name} write. Do not edit.\n${stringify(index, { lineWidth: 0 })}`;
}
