import { parseRecordGroup } from "#metalbrain/records/utils/parseRecordGroup.ts";
import { toRecordItems } from "#metalbrain/records/utils/toRecordItems.ts";
import type { Filesystem } from "#metalbrain/files";
import type { RecordKind } from "#metalbrain/records/types";
import type { File } from "#types";

/**
 * The texts of the fields of `entry` the entry of its ID in `file`, as read
 * before the write, does not hold already.
 */
export async function listAddedTexts(
  filesystem: Filesystem,
  kind: RecordKind,
  file: File,
  entry: { readonly id: string } & Readonly<
    Record<string, string | readonly string[] | undefined>
  >,
): Promise<readonly string[]> {
  const parsed = parseRecordGroup(kind, (await filesystem.read(file)) ?? "");

  const stored = parsed.kind === "invalid"
    ? undefined
    : parsed.entries.find(({ loose }) => loose.id === entry.id);

  const held = stored?.valid === true ? stored.entry : undefined;

  return Object.keys(kind.fields).flatMap((key) => {
    const known = new Set(toRecordItems(held?.[key]));

    return toRecordItems(entry[key]).filter((item) => !known.has(item));
  });
}
