import { basename } from "node:path";

import { sort } from "@auaust/toolkit/array";

import { sharedFilesKind } from "#instructions/constants";
import { collectReadings } from "#instructions/form";
import { listTextFiles } from "#instructions/operations/listTextFiles.ts";
import { findPublishedDocument } from "#instructions/utils/findPublishedDocument.ts";
import { listRegistryDocuments } from "#instructions/utils/listRegistryDocuments.ts";
import type {
  InstructionRegistry,
  InstructionText,
  PublishedDocument,
} from "#instructions/types";
import type { FragmentSources } from "#project/profile";
import type { File } from "#types";

interface SharedFile {
  readonly name: string;
  readonly source: File;
  readonly reference: string;
  readonly text: InstructionText;
  /**
   * Names of the shared files a document reads, those its markers name aside.
   */
  readonly reads: readonly string[];
}

function readShared(
  source: File,
  origin: URL,
  published: readonly PublishedDocument[],
): Pick<SharedFile, "reads" | "text"> {
  const text = `${sharedFilesKind}/${basename(source, ".md")}`;

  const found = published.find((candidate) => {
    return (
      candidate.origin.href === origin.href && candidate.document.text === text
    );
  });

  if (found === undefined) {
    return {
      text: { source },
      reads: [],
    };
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
 * sources, sorted by file name, each a document where a package publishes it.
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

  const files = shipped.flat().map(({ file, specifier, origin }) => {
    return {
      name: basename(file),
      source: file,
      reference: specifier,
      ...readShared(file, origin, published),
    };
  });

  return sort(files, (left, right) => left.name.localeCompare(right.name));
}
