import { max } from "@auaust/toolkit/math";

import { renumberEntry } from "#tools/planning/contract";
import type {
  DraftBodyMerge,
  MergeVersions,
  PartList,
  RenumberedEntry,
} from "#tools/planning/drafts/types";

function toSources(list: PartList | undefined) {
  return new Map(list?.parts.map(({ key, source }) => [key, source]));
}

const bare = (source: string) => source.replace(/^(?:[-*+]|\d+[.)])\s+/, "");

/**
 * Whether a side moved an entry of the base to another place, which merging by
 * place would misread; a text several notes share moves only on leaving one.
 */
function movesEntry(
  base: ReadonlyMap<number, string>,
  side: ReadonlyMap<number, string>,
) {
  function holds(
    entries: ReadonlyMap<number, string>,
    key: number,
    text: string,
  ) {
    const source = entries.get(key);

    return source !== undefined && bare(source) === text;
  }

  return [...base].some(([key, source]) => {
    const text = bare(source);

    return (
      !holds(side, key, text) &&
      [...side.keys()].some((other) => {
        return holds(side, other, text) && !holds(base, other, text);
      })
    );
  });
}

function mergeKnown(
  where: string,
  { base, remote, local }: MergeVersions<ReadonlyMap<number, string>>,
) {
  const merged = new Map<number, string>();
  const conflicts: string[] = [];

  for (const [key, source] of base) {
    const published = remote.get(key);
    const drafted = local.get(key);

    if (drafted !== source && published !== source && drafted !== published) {
      conflicts.push(`**${where}** ${key}`);
    }

    const kept = drafted === source ? published : drafted;

    if (kept !== undefined) {
      merged.set(key, kept);
    }
  }

  return { merged, conflicts };
}

function listAdded(
  base: ReadonlyMap<number, string>,
  side: ReadonlyMap<number, string>,
) {
  return [...side].filter(([key]) => !base.has(key));
}

/**
 * Merges a list entry by entry, those both sides added surviving, the
 * draft's numbered last.
 */
export function mergePartList(
  where: string,
  { base, remote, local }: MergeVersions<PartList | undefined>,
): Pick<DraftBodyMerge, "conflicts" | "renumbered"> & {
  readonly parts: readonly string[];
} {
  const fetched = toSources(base);
  const theirs = toSources(remote);
  const ours = toSources(local);

  const numbered = (remote ?? local)?.numbered;

  if (
    [base, remote, local].some((list) => {
      return list !== undefined && list.numbered !== numbered;
    }) ||
    movesEntry(fetched, theirs) ||
    movesEntry(fetched, ours)
  ) {
    return {
      parts: [],
      conflicts: [`**${where}**`],
      renumbered: [],
    };
  }

  const { merged, conflicts } = mergeKnown(where, {
    base: fetched,
    remote: theirs,
    local: ours,
  });

  const given = new Map(
    listAdded(fetched, theirs).map(([key, source]) => {
      return [bare(source), key];
    }),
  );

  const renumbered: RenumberedEntry[] = [];

  for (const [key, source] of listAdded(fetched, theirs)) {
    merged.set(key, source);
  }

  let last = [...merged.keys(), ...fetched.keys()].reduce(
    (highest, key) => max(highest, key),
    0,
  );

  for (const [key, source] of listAdded(fetched, ours)) {
    const number = given.get(bare(source)) ?? last + 1;

    last = max(last, number);

    merged.set(number, renumberEntry(source, number));

    if (numbered === true && number !== key) {
      renumbered.push({
        where,
        from: key,
        to: number,
      });
    }
  }

  return {
    parts: [...merged].sort(([a], [b]) => a - b).map(([, source]) => source),
    conflicts,
    renumbered,
  };
}
