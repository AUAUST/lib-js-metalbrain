import { isRecordId } from "#tools/records/store/ids";
import { findRecord } from "#tools/records/store/operations/findRecord.ts";
import { findRecords } from "#tools/records/store/operations/findRecords.ts";
import { namesEntry } from "#tools/records/store/operations/namesEntry.ts";
import { writeRecordDocument } from "#tools/records/store/operations/writeRecordDocument.ts";
import { listRecordPaths } from "#tools/records/store/utils/listRecordPaths.ts";
import { sortRecordEntryNode } from "#tools/records/store/utils/sortRecordEntryNode.ts";
import type { Filesystem } from "#project/files";
import type {
  RecordKind,
  RecordWait,
  RecordWriteOptions,
} from "#tools/records/store/types";

async function namesPath(
  filesystem: Filesystem,
  paths: readonly string[],
): Promise<boolean> {
  for (const path of paths) {
    if (await namesEntry(filesystem, path)) {
      return true;
    }
  }

  return false;
}

/**
 * Stages `wait` on every `kind` entry `ids` name, replacing the one it holds, or
 * its removal when `undefined`.
 *
 * @throws {Error} When the kind declares no waits, an ID names no entry, an entry
 * has no wait to remove, waits on itself or an unknown entry, or has no existing
 * path among its sites for `wait.read` to be compared with, or the entry would
 * break the kind's schema.
 */
export async function setRecordWaits(
  filesystem: Filesystem,
  kind: RecordKind,
  ids: readonly string[],
  wait: RecordWait | undefined,
  options: RecordWriteOptions,
): Promise<void> {
  if (kind.waits === undefined) {
    throw new Error(`The ${kind.name} records take no waits`);
  }

  const located = await findRecords(
    filesystem,
    ids,
    () => kind,
    "No entry was changed:",
  );

  if (wait !== undefined && isRecordId(wait.on)) {
    await findRecord(filesystem, kind, wait.on);

    if (ids.includes(wait.on)) {
      throw new Error(
        `The ${kind.name} entry ${wait.on} cannot wait on itself`,
      );
    }
  }

  for (const {
    found: { id },
  } of located) {
    const found = await findRecord(filesystem, kind, id);

    const { document, node, entry } = found;

    if (wait === undefined) {
      if (!node.delete("wait")) {
        throw new Error(`The ${kind.name} entry ${id} waits on nothing`);
      }
    } else {
      if (
        wait.read !== undefined &&
        !(await namesPath(filesystem, listRecordPaths(kind, entry)))
      ) {
        throw new Error(
          `The ${kind.name} entry ${id} names no file its reason was read in: add it first with \`pnpm metalbrain ${kind.name} update ${id} --sites <sites>\``,
        );
      }

      node.set("wait", document.createNode(wait));

      sortRecordEntryNode(kind, node);
    }

    await writeRecordDocument(filesystem, kind, found, {
      id,
      ...(wait !== undefined && {
        addition: {
          name: "wait",
          text: wait.why ?? wait.questions?.join("\n\n") ?? "",
        },
      }),
      ...options,
    });
  }
}
