import { isMap, isScalar, isSeq } from "yaml";

import { isString } from "@auaust/toolkit";

import { readRecordDocument } from "#metalbrain/records/operations/readRecordDocument.ts";
import { readRecordGroups } from "#metalbrain/records/operations/readRecordGroups.ts";
import { writeRecordDocument } from "#metalbrain/records/operations/writeRecordDocument.ts";
import { writeRecordIndex } from "#metalbrain/records/operations/writeRecordIndex.ts";
import { splitRecordSite } from "#metalbrain/records/utils/splitRecordSite.ts";
import type { Filesystem } from "#metalbrain/files";
import type {
  RecordKind,
  RecordSiteRelocation,
  RecordWriteOptions,
} from "#metalbrain/records/types";

function normalizePath(path: string): string {
  return path.replace(/^(?:\.\/)+/u, "").replace(/\/+$/u, "");
}

function relocateSite(site: string, from: string, to: string) {
  const { path } = splitRecordSite(site);

  if (path !== from && !path.startsWith(`${from}/`)) {
    return;
  }

  return `${to}${site.slice(from.length)}`;
}

/**
 * Stages every `kind` site at or under the path `from` rewritten under `to`, its
 * line kept, then regenerates the kind's index. A site left as written may name
 * a missing file, for a later relocation to rewrite.
 *
 * @returns Each rewritten site, with its entry's ID, in group then entry order.
 * @throws {Error} When no site names `from`, or a rewritten entry would break
 * the kind's schema, such as a site naming no file, staging nothing.
 */
export async function relocateRecordSites(
  filesystem: Filesystem,
  kind: RecordKind,
  { from, to }: { from: string; to: string },
  options: RecordWriteOptions,
): Promise<RecordSiteRelocation[]> {
  const source = normalizePath(from);

  const target = normalizePath(to);

  const keys = Object.keys(kind.fields).filter((key) => {
    return kind.fields[key]?.type === "sites";
  });

  const relocations: RecordSiteRelocation[] = [];

  for (const { name } of await readRecordGroups(filesystem, kind)) {
    const record = await readRecordDocument(filesystem, kind, name);

    const changed = new Map<string, Set<string>>();

    for (const node of record.entries.items) {
      const id: unknown = isMap(node) ? node.get("id") : undefined;

      if (!isMap(node) || !isString(id)) {
        continue;
      }

      const rewritten = new Set<string>();

      for (const key of keys) {
        const sites = node.get(key, true);

        for (const item of isSeq(sites) ? sites.items : []) {
          if (!isScalar(item) || !isString(item.value)) {
            continue;
          }

          const relocated = relocateSite(item.value, source, target);

          if (relocated === undefined) {
            continue;
          }

          relocations.push({
            id,
            site: item.value,
            relocated,
          });

          item.value = relocated;

          rewritten.add(relocated);
        }
      }

      if (rewritten.size > 0) {
        changed.set(id, rewritten);
      }
    }

    for (const [id, rewritten] of changed) {
      await writeRecordDocument(filesystem, kind, record, {
        id,
        rewritten,
        ...options,
      });
    }
  }

  if (relocations.length === 0) {
    throw new Error(
      `No ${kind.name} site names \`${source}\` or a path under it`,
    );
  }

  await writeRecordIndex(filesystem, kind);

  return relocations;
}
