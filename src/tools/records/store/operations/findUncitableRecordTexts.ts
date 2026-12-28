import {
  formatUncitableCitations,
  splitCitedPath,
  type CitationPolicy,
} from "#project/texts";
import { namesEntry } from "#tools/records/store/operations/namesEntry.ts";
import { toRecordItems } from "#tools/records/store/utils/toRecordItems.ts";
import type { Filesystem } from "#project/files";
import type { RecordKind } from "#tools/records/store/types";

async function findUncitableSites(
  filesystem: Filesystem,
  citations: CitationPolicy,
  sites: readonly string[],
): Promise<readonly string[]> {
  const paths = new Map<string, string>();

  for (const site of sites) {
    const { path } = splitCitedPath(site);

    if (await namesEntry(filesystem, path)) {
      paths.set(site, path);
    }
  }

  const uncitable = new Set(
    await citations.findUncitablePaths([...new Set(paths.values())]),
  );

  return [...paths]
    .filter(([, path]) => uncitable.has(path))
    .map(([site]) => site);
}

/**
 * Each field of one `kind` entry, named `subject`, whose sites or prose cite
 * what `citations` finds uncitable. A site counts as a path only when it names
 * an existing entry, since `<owner>/<repo>` may match an ignore rule.
 */
export async function findUncitableRecordTexts(
  filesystem: Filesystem,
  kind: RecordKind,
  citations: CitationPolicy,
  subject: string,
  entry: Readonly<Record<string, string | readonly string[] | undefined>>,
): Promise<string[]> {
  const violations: string[] = [];

  for (const [key, { type }] of Object.entries(kind.fields)) {
    const items = toRecordItems(entry[key]);

    const found = type === "sites"
      ? await findUncitableSites(filesystem, citations, items)
      : await citations.findUncitableCitations(items.join("\n\n"));

    if (found.length > 0) {
      violations.push(
        formatUncitableCitations(
          `${subject}: ${key}`,
          found,
          citations.lastingOption,
        ),
      );
    }
  }

  return violations;
}
