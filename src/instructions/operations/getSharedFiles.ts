import { basename } from "node:path";

import { filterMap, sort } from "@auaust/toolkit/array";

import { sharedFilesKind } from "#instructions/constants";
import { collectReadings } from "#instructions/form";
import { listTextFiles } from "#instructions/operations/listTextFiles.ts";
import { findPublishedDocument } from "#instructions/utils/findPublishedDocument.ts";
import { listRegistryDocuments } from "#instructions/utils/listRegistryDocuments.ts";
import type {
  InstructionRegistry,
  PublishedDocument,
  SharedFile,
} from "#instructions/types";
import type { FragmentSources } from "#project/profile";
import type { File } from "#types";

function readShared(
  source: File,
  origin: URL,
  published: readonly PublishedDocument[],
): Pick<SharedFile, "reads" | "text"> | undefined {
  const text = `${sharedFilesKind}/${basename(source, ".md")}`;

  const found = published.find((candidate) => {
    return (
      candidate.origin.href === origin.href && candidate.document.text === text
    );
  });

  if (found === undefined) {
    return;
  }

  const { document, package: owner } = found;

  const readings = collectReadings(document, owner, {
    findDocument: (reference) => findPublishedDocument(published, reference),
  });

  return {
    text: {
      document,
      package: owner,
      published,
    },
    reads: readings.map((read) => `${basename(read.text)}.md`),
  };
}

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

  const shipped = await Promise.all(
    fragments.origins.map(async (origin) => {
      const files = await listTextFiles(origin, sharedFilesKind);

      return files.map((found) => {
        return { ...found, origin };
      });
    }),
  );

  const references = new Map<string, string>();

  for (const { file, specifier } of shipped.flat()) {
    const name = basename(file);

    const first = references.get(name);

    if (first !== undefined) {
      throw new Error(
        `Shared agent file "${name}" is shipped twice: ${first} and ${specifier}`,
      );
    }

    references.set(name, specifier);
  }

  const files = filterMap(shipped.flat(), ({ file, specifier, origin }) => {
    const read = readShared(file, origin, published);

    return (
      read && {
        name: basename(file),
        source: file,
        reference: specifier,
        ...read,
      }
    );
  });

  return sort(files, (left, right) => left.name.localeCompare(right.name));
}
