import { listBlocks } from "#foundation/markdown";
import { listSectionEntries, locateEntry } from "#tools/planning/contract";
import { mergePartList } from "#tools/planning/drafts/utils/mergePartList.ts";
import type {
  DraftBodyMerge,
  MergeVersions,
  PartList,
} from "#tools/planning/drafts/types";

interface Outline {
  readonly lists: ReadonlyMap<string, PartList>;
  readonly frame: string;
  readonly source: string;
}

/**
 * The lists of a section by where they stand, and the text around them;
 * `undefined` when one place holds several, so that no number names one entry.
 */
function outline(section: string, source: string): Outline | undefined {
  const entries = listSectionEntries(section, source);

  const lists = new Map<string, PartList>();

  let frame = "";
  let from = 0;

  for (const block of listBlocks(source)) {
    if (block.kind !== "list") {
      continue;
    }

    const held = entries.filter(({ start }) => {
      return start >= block.start && start < block.end;
    });

    const [first] = held;

    if (first === undefined) {
      continue;
    }

    const where = locateEntry(section, first);

    if (lists.has(where)) {
      return;
    }

    lists.set(where, {
      where,
      start: block.start,
      end: block.end,
      numbered: first.number !== undefined,
      loose: held.some(({ end }, index) => {
        const next = held[index + 1];

        return (
          next !== undefined && /\n\s*\n/.test(source.slice(end, next.start))
        );
      }),
      parts: held.map(({ number, start, end }, index) => {
        return {
          key: number ?? index + 1,
          source: source.slice(start, end).trim(),
        };
      }),
    });

    frame += `${source.slice(from, block.start).trim()}\n\0\n`;

    from = block.end;
  }

  return {
    lists,
    frame: `${frame}${source.slice(from).trim()}`,
    source,
  };
}

/**
 * Merges a section both sides changed by the entries of its lists, the draft's
 * new ones numbered last; `undefined` when they both changed something else.
 */
export function mergeDraftSection(
  section: string,
  versions: MergeVersions<string>,
): DraftBodyMerge | undefined {
  const base = outline(section, versions.base);
  const remote = outline(section, versions.remote);
  const local = outline(section, versions.local);

  if (base === undefined || remote === undefined || local === undefined) {
    return;
  }

  if (
    local.frame !== base.frame &&
    remote.frame !== base.frame &&
    local.frame !== remote.frame
  ) {
    return;
  }

  const kept = local.frame === base.frame ? remote : local;

  const wheres = new Set(
    [base, remote, local].flatMap(({ lists }) => {
      return [...lists.keys()];
    }),
  );

  const merges = [...wheres].map((where) => {
    return {
      where,
      ...mergePartList(where, {
        base: base.lists.get(where),
        remote: remote.lists.get(where),
        local: local.lists.get(where),
      }),
    };
  });

  if (
    merges.some(({ where, parts }) => {
      return parts.length > 0 && !kept.lists.has(where);
    })
  ) {
    return;
  }

  let body = "";
  let from = 0;

  for (const { where, start, end, loose } of kept.lists.values()) {
    const parts = merges.find((merge) => merge.where === where)?.parts ?? [];

    body += `${kept.source.slice(from, start)}${parts.join(loose ? "\n\n" : "\n")}`;

    from = end;
  }

  return {
    body: `${body}${kept.source.slice(from)}`.trim(),
    conflicts: merges.flatMap(({ conflicts }) => conflicts),
    renumbered: merges.flatMap(({ renumbered }) => renumbered),
  };
}
