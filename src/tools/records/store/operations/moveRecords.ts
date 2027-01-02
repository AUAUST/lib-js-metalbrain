import { findRecord } from "#tools/records/store/operations/findRecord.ts";
import { findRecords } from "#tools/records/store/operations/findRecords.ts";
import { readRecordDocument } from "#tools/records/store/operations/readRecordDocument.ts";
import { removeRecordEntry } from "#tools/records/store/operations/removeRecordEntry.ts";
import { writeRecordDocument } from "#tools/records/store/operations/writeRecordDocument.ts";
import { writeRecordIndex } from "#tools/records/store/operations/writeRecordIndex.ts";
import { appendRecordEntry } from "#tools/records/store/utils/appendRecordEntry.ts";
import { appendRecordTaps } from "#tools/records/store/utils/appendRecordTaps.ts";
import { listRecordKeys } from "#tools/records/store/utils/listRecordKeys.ts";
import { removeRecordTaps } from "#tools/records/store/utils/removeRecordTaps.ts";
import type { Filesystem } from "#project/files";
import type {
  LocatedRecord,
  RecordKind,
  RecordOptionsLoader,
  RecordTap,
} from "#tools/records/store/types";

function resolveGroup(kind: RecordKind, group: string | undefined): string {
  if (group !== undefined) {
    return group;
  }

  if ("directory" in kind.location) {
    throw new Error(
      `The ${kind.name} entries are kept by category: name one, as \`pnpm metalbrain ${kind.name} categories\` lists them`,
    );
  }

  return kind.name;
}

function checkNothingLost(
  kind: RecordKind,
  { id, entry }: LocatedRecord["found"],
  taps: readonly RecordTap[],
): void {
  const kept = listRecordKeys(kind);

  const lost = Object.keys(entry).filter((key) => !kept.includes(key));

  if (taps.length > 0 && kind.taps !== true) {
    lost.push("taps");
  }

  if (lost.length > 0) {
    throw new Error(
      `The ${kind.name} entries hold no ${lost
        .map((key) => {
          return `\`${key}\``;
        })
        .join(", ")}, which ${id} would lose`,
    );
  }
}

/**
 * Stages the move of every entry `givens` name to the group `group` of the kind
 * `to`, by default the entry's own; its ID, `created`, taps and links are kept,
 * as are the links to it.
 *
 * @throws {Error} When `findRecords` fails on any ID, an entry already belongs
 * to that group, the group is missing or unstated for a kind keeping several, or
 * an entry would lose a field there or break the kind's schema.
 */
export async function moveRecords(
  filesystem: Filesystem,
  kinds: readonly RecordKind[],
  givens: readonly string[],
  {
    to,
    group: givenGroup,
  }: { readonly to?: RecordKind; readonly group?: string | undefined },
  optionsOf: RecordOptionsLoader,
): Promise<void> {
  const located = await findRecords(
    filesystem,
    kinds,
    givens,
    "No entry was moved:",
  );

  for (const {
    kind: from,
    found: { id },
  } of located) {
    const kind = to ?? from;

    const group = resolveGroup(kind, givenGroup);

    const { found } = await findRecord(filesystem, [from], id);

    if (from.name === kind.name && found.group === group) {
      throw new Error(
        `The ${kind.name} entry ${id} already belongs to ${group}`,
      );
    }

    const target = await readRecordDocument(filesystem, kind, group);

    const taps = removeRecordTaps(found, id);

    checkNothingLost(kind, found, taps);

    appendRecordEntry(kind, target, found.entry);

    appendRecordTaps(target, taps);

    await writeRecordDocument(filesystem, kind, target, {
      id,
      ...(await optionsOf(kind)),
    });

    await removeRecordEntry(filesystem, found);

    for (const changed of new Set([from, kind])) {
      await writeRecordIndex(filesystem, changed);
    }
  }
}
