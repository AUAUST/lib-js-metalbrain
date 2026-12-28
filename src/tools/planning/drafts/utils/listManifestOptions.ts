import { describeWithheldLabels } from "#tools/github";
import type {
  ManifestField,
  ManifestTarget,
} from "#tools/planning/drafts/types";

function listNames(names: readonly string[]) {
  return names.join(", ") || "none";
}

/**
 * What a draft of `target` states of the options of its labels and `fields`,
 * by manifest key.
 */
export function listManifestOptions(
  { labels, repository }: ManifestTarget,
  fields: readonly ManifestField[],
): ReadonlyMap<string, string> {
  return new Map([
    [
      "labels",
      labels === undefined
        ? describeWithheldLabels(repository)
        : listNames(labels),
    ],
    ...fields
      .filter(({ options }) => options.length > 0)
      .map(({ name, options }) => {
        return [name, listNames(options.map((option) => option.name))] as const;
      }),
  ]);
}
