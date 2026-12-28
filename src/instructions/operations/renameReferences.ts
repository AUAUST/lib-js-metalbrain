import { createPathResolver } from "#instructions/utils/createPathResolver.ts";
import { formatReferenceMarker } from "#instructions/utils/formatReferenceMarker.ts";
import { formatTextReference } from "#instructions/utils/formatTextReference.ts";
import { listReferences } from "#instructions/utils/listReferences.ts";
import { readInstructionPath } from "#instructions/utils/readInstructionPath.ts";
import { readPackageName } from "#instructions/utils/readPackageName.ts";
import type { InstructionRegistry } from "#instructions/types";
import type { Filesystem } from "#project/files";
import type { File } from "#types";

/**
 * Brings each `@reference` marker of `files` naming an instruction by a former
 * name to its current one, in the package shipping it.
 *
 * @throws {Error} Two active instructions of a package state the same former name.
 */
export async function renameReferences(
  filesystem: Filesystem,
  files: readonly File[],
  instructions: InstructionRegistry,
): Promise<void> {
  const resolvers = new Map(
    [
      ...Map.groupBy(instructions, ({ reference }) => {
        return readPackageName(reference);
      }),
    ].map(([name, shipped]) => {
      return [name, createPathResolver(shipped)] as const;
    }),
  );

  for (const file of files) {
    const content = await filesystem.read(file);

    if (content === undefined) {
      continue;
    }

    let renamed = content;

    for (const reference of new Set(listReferences(content))) {
      const name = readPackageName(reference);
      const path = readInstructionPath(reference);

      const current = path === undefined
        ? undefined
        : resolvers.get(name)?.(path);

      if (current !== undefined && current !== path) {
        renamed = renamed.replaceAll(formatReferenceMarker(reference), () => {
          return formatReferenceMarker(
            formatTextReference(name, `${current}.md`),
          );
        });
      }
    }

    if (renamed !== content) {
      await filesystem.write(file, renamed);
    }
  }
}
