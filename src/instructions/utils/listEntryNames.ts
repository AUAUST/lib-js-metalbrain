import type { EntryShape } from "@auaust/nexus/extensions";

/**
 * The name of a contributed entry, then its former ones.
 */
export function listEntryNames({
  name,
  formerNames = [],
}: Pick<EntryShape, "formerNames" | "name">): readonly string[] {
  return [name ?? [], formerNames].flat();
}
