import { parse, record, string, unknown } from "valibot";
import { isMap } from "yaml";

import { parseRecordId } from "#tools/records/store/ids";
import { readRecordDocument } from "#tools/records/store/operations/readRecordDocument.ts";
import { readRecordIndex } from "#tools/records/store/operations/readRecordIndex.ts";
import type { Filesystem } from "#project/files";
import type {
  FoundRecord,
  LocatedRecord,
  RecordKind,
} from "#tools/records/store/types";

const entrySchema = record(string(), unknown());

async function findGroup(
  filesystem: Filesystem,
  kind: RecordKind,
  id: string,
): Promise<string | undefined> {
  const { location } = kind;

  if (!("directory" in location)) {
    return kind.name;
  }

  const index = await readRecordIndex(filesystem, { ...kind, location });

  const [group] = (
    Object.entries(index).find(([, { entries }]) => entries.includes(id)) ?? []
  );

  return group;
}

async function findIn(
  filesystem: Filesystem,
  kind: RecordKind,
  id: string,
): Promise<FoundRecord | undefined> {
  const group = await findGroup(filesystem, kind, id);

  if (group === undefined) {
    return;
  }

  const document = await readRecordDocument(filesystem, kind, group);

  const position = document.entries.items.findIndex((item) => {
    return isMap(item) && item.get("id") === id;
  });

  const node = document.entries.items[position];

  if (!isMap(node)) {
    if ("directory" in kind.location) {
      throw new Error(
        `${document.file}: the ${kind.name} index lists the entry ${id}, the file lacks it`,
      );
    }

    return;
  }

  return {
    ...document,
    id,
    position,
    node,
    entry: parse(entrySchema, node.toJSON()),
  };
}

/**
 * The entry `id` and the one of `kinds` holding it: the kind of its namespace is
 * read first, then every other, as an entry moved to another log keeps its ID.
 *
 * @throws {Error} When `id` has no entry ID's form, none of `kinds` holds it, or
 * an index lists it in a group file lacking it.
 */
export async function findRecord(
  filesystem: Filesystem,
  kinds: readonly RecordKind[],
  id: string,
): Promise<LocatedRecord> {
  const namespace = parseRecordId(id)?.namespace;

  if (namespace === undefined) {
    throw new Error(
      `"${id}": expected an entry ID as <prefix>-xxxxxx, 6 hex characters`,
    );
  }

  const ownFirst = kinds.toSorted((first, second) => {
    return (
      Number(second.namespace === namespace) -
      Number(first.namespace === namespace)
    );
  });

  for (const kind of ownFirst) {
    const found = await findIn(filesystem, kind, id);

    if (found !== undefined) {
      return { kind, found };
    }
  }

  throw new Error(
    `No open entry ${id}: closed, or never recorded here; find open entries with \`pnpm metalbrain search <keyword>\``,
  );
}
