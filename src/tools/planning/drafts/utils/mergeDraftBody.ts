import { splitSections } from "#foundation/markdown";
import { mergeDraftSection } from "#tools/planning/drafts/utils/mergeDraftSection.ts";
import type {
  DraftBodyMerge,
  MergeVersions,
} from "#tools/planning/drafts/types";

interface BodyPart {
  readonly name: string | undefined;
  readonly source: string;
}

function readSections(body: string) {
  const counts = new Map<string, number>();

  return new Map<string, BodyPart>(
    splitSections(body, 2)
      .map(({ name, source }) => {
        return { name, source: source.trim() };
      })
      .filter(({ name, source }) => {
        return name !== undefined || source !== "";
      })
      .map(({ name, source }) => {
        const count = counts.get(name ?? "") ?? 0;

        counts.set(name ?? "", count + 1);

        return [`${name ?? ""}\n${count}`, { name, source }] as const;
      }),
  );
}

function orderKeys(local: readonly string[], remote: readonly string[]) {
  const ordered = [...local];

  for (const [index, key] of remote.entries()) {
    if (ordered.includes(key)) {
      continue;
    }

    const previous = remote[index - 1];

    ordered.splice(
      previous === undefined ? 0 : ordered.indexOf(previous) + 1,
      0,
      key,
    );
  }

  return ordered;
}

function mergePart(
  name: string | undefined,
  base: string | undefined,
  remote: string | undefined,
  local: string | undefined,
): DraftBodyMerge {
  if (local === base || local === remote || remote === base) {
    return {
      body: (local === base ? remote : local) ?? "",
      conflicts: [],
      renumbered: [],
    };
  }

  const merge = (
    name === undefined || remote === undefined || local === undefined
  )
    ? undefined
    : mergeDraftSection(name, {
        base: base ?? `## ${name}`,
        remote,
        local,
      });

  return (
    merge ?? {
      body: "",
      conflicts: [
        name === undefined ? "the text above its sections" : `**${name}**`,
      ],
      renumbered: [],
    }
  );
}

/**
 * Merges what the draft and GitHub changed since the claim: a section one side
 * changed comes from it, one both changed merges by the entries of its lists.
 */
export function mergeDraftBody({
  base,
  remote,
  local,
}: MergeVersions<string>): DraftBodyMerge {
  if (local === base || local === remote || remote === base) {
    return {
      body: local === base ? remote : local,
      conflicts: [],
      renumbered: [],
    };
  }

  const claimed = readSections(base);
  const published = readSections(remote);
  const drafted = readSections(local);

  const merges = orderKeys([...drafted.keys()], [...published.keys()]).map(
    (key) => {
      return mergePart(
        (drafted.get(key) ?? published.get(key))?.name,
        claimed.get(key)?.source,
        published.get(key)?.source,
        drafted.get(key)?.source,
      );
    },
  );

  return {
    body: merges
      .map(({ body }) => body)
      .filter((body) => body !== "")
      .join("\n\n"),
    conflicts: merges.flatMap(({ conflicts }) => conflicts),
    renumbered: merges.flatMap(({ renumbered }) => renumbered),
  };
}
