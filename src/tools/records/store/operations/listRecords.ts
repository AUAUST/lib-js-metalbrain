import { readRecordGroup } from "#tools/records/store/operations/readRecordGroup.ts";
import { readRecordGroups } from "#tools/records/store/operations/readRecordGroups.ts";
import { readRecordRelations } from "#tools/records/store/operations/readRecordRelations.ts";
import { isCreatedIn } from "#tools/records/store/utils/isCreatedIn.ts";
import { orderRecordEntry } from "#tools/records/store/utils/orderRecordEntry.ts";
import { splitRecordLinks } from "#tools/records/store/utils/splitRecordLinks.ts";
import type { Filesystem } from "#project/files";
import type {
  RecordKind,
  RecordPeriod,
  RecordRelation,
} from "#tools/records/store/types";

/**
 * Every entry of the group files of `kind`, or of `group` alone, in file order,
 * each with its group, its `created`, its taps in list order, the entries related
 * to it, its wait when it has one, and its other keys in the order the kind writes
 * them; only those created within `period` when given, as `isCreatedIn` reads
 * it. Those related are read from `relations`, by default those within `kind`.
 *
 * @throws {Error} When `group` is missing, or a group file read is unparsable.
 */
export async function listRecords(
  filesystem: Filesystem,
  kind: RecordKind,
  group?: string,
  period: RecordPeriod = {},
  relations?: ReadonlyMap<string, readonly RecordRelation[]>,
) {
  const groups = group === undefined
    ? await readRecordGroups(filesystem, kind)
    : [await readRecordGroup(filesystem, kind, group)];

  const related = relations ?? (await readRecordRelations(filesystem, [kind]));

  return groups.flatMap((read) => {
    if (read === undefined) {
      throw new Error(
        `No ${kind.name} category "${group}": list them with \`pnpm metalbrain ${kind.name} categories\``,
      );
    }

    if (read.kind === "invalid") {
      throw new Error(`${read.file}: invalid YAML: ${String(read.error)}`);
    }

    const taps = Map.groupBy(read.taps, ({ id }) => id);

    return read.entries
      .filter(({ loose }) => {
        return isCreatedIn(loose.created, period);
      })
      .map(({ loose }) => {
        const { created, ...keys } = loose;

        const { entry, ...waiting } = splitRecordLinks(kind, keys);

        return {
          group: read.name,
          created,
          taps: (loose.id === undefined ? undefined : taps.get(loose.id)) ?? [],
          related: (
            (loose.id === undefined ? undefined : related.get(loose.id)) ?? []
          ),
          ...waiting,
          entry: orderRecordEntry(kind, entry),
        };
      });
  });
}
