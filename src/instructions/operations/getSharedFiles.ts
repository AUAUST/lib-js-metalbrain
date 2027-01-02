import { basename, dirname } from "node:path";

import { sort } from "@auaust/toolkit/array";

import { metalbrainPackage, sharedFilesKind } from "#instructions/constants";
import { collectReadings } from "#instructions/form";
import { findTextFile } from "#instructions/operations/findTextFile.ts";
import { findPublishedDocument } from "#instructions/utils/findPublishedDocument.ts";
import { listRegistryDocuments } from "#instructions/utils/listRegistryDocuments.ts";
import type { InstructionRegistry, SharedFile } from "#instructions/types";
import type { FragmentSources } from "#project/profile";

/**
 * The supporting files several skills share, shipped by the given fragment
 * sources and published by their package, sorted by file name.
 *
 * @throws {Error} Two origins ship a shared file of the same name.
 */
export async function getSharedFiles({
  fragments,
  instructions,
}: {
  fragments: FragmentSources;
  instructions: InstructionRegistry;
}): Promise<readonly SharedFile[]> {
  const published = listRegistryDocuments(instructions);

  const origins = new Set(fragments.origins.map(({ href }) => href));

  const shared = published.filter(({ package: owner, origin, document }) => {
    return (
      dirname(document.text) === sharedFilesKind &&
      (owner === metalbrainPackage || origins.has(origin.href))
    );
  });

  const files = new Map<string, SharedFile>();

  for (const { package: owner, origin, document } of shared) {
    const found = await findTextFile([origin], document.text, owner);

    if (found === undefined) {
      continue;
    }

    const { file: source, specifier: reference } = found;

    const name = basename(reference);
    const first = files.get(name);

    if (first !== undefined && first.source !== source) {
      throw new Error(
        `Shared agent file "${name}" is shipped twice: ${first.reference} and ${reference}`,
      );
    }

    const readings = collectReadings(document, owner, {
      findDocument: (read) => findPublishedDocument(published, read),
    });

    files.set(
      name,
      first ?? {
        name,
        source,
        reference,
        text: {
          document,
          package: owner,
          published,
        },
        reads: readings.map(({ text }) => `${basename(text)}.md`),
      },
    );
  }

  return sort([...files.values()], (left, right) => {
    return left.name.localeCompare(right.name);
  });
}
