import { isArray, isString } from "@auaust/toolkit";
import { defined } from "@auaust/toolkit/object";

import { readRecordGroups } from "#tools/records/store/operations/readRecordGroups.ts";
import type { Filesystem } from "#project/files";
import type { RecordKind, RecordRelation } from "#tools/records/store/types";

/**
 * The entries related to each entry of `kinds`, by ID: those it names and those
 * naming it, each once; IDs no entry holds are left out.
 */
export async function readRecordRelations(
  filesystem: Filesystem,
  kinds: readonly RecordKind[],
): Promise<ReadonlyMap<string, readonly RecordRelation[]>> {
  const related = new Map<string, Set<string>>();

  if (kinds.every((kind) => kind.related !== true)) {
    return new Map();
  }

  const titles = new Map<string, string | undefined>();

  function relate(id: string, other: string) {
    related.set(id, (related.get(id) ?? new Set()).add(other));
  }

  const read = await Promise.all(
    kinds.map(async (kind) => {
      const groups = await readRecordGroups(filesystem, kind);

      return groups.flatMap((group) => {
        return group.kind === "invalid"
          ? []
          : group.entries.map(({ loose }) => {
              return { kind, entry: loose };
            });
      });
    }),
  );

  for (const { kind, entry } of read.flat()) {
    const { id, related: named } = entry;

    if (id === undefined) {
      continue;
    }

    const title = kind.title === undefined ? undefined : entry[kind.title];

    titles.set(id, isString(title) ? title : undefined);

    for (const other of kind.related === true && isArray(named)
      ? named.filter(isString)
      : []) {
      relate(id, other);

      relate(other, id);
    }
  }

  return new Map(
    [...related].map(([id, others]) => {
      return [
        id,
        [...others]
          .filter((other) => titles.has(other))
          .map((other) => defined({ id: other, title: titles.get(other) })),
      ];
    }),
  );
}
