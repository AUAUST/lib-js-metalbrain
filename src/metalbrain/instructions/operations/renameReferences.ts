import { createPathResolver } from "#metalbrain/instructions/utils/createPathResolver.ts";
import { formatReferenceMarker } from "#metalbrain/instructions/utils/formatReferenceMarker.ts";
import { formatTextReference } from "#metalbrain/instructions/utils/formatTextReference.ts";
import { listReferences } from "#metalbrain/instructions/utils/listReferences.ts";
import { readInstructionPath } from "#metalbrain/instructions/utils/readInstructionPath.ts";
import { readPackageName } from "#metalbrain/instructions/utils/readPackageName.ts";
import type { Filesystem } from "#metalbrain/files";
import type { InstructionRegistry } from "#metalbrain/instructions/types";
import type { File } from "#types";

/**
 * Brings each `@reference` marker of `files` naming an instruction by a former
 * name to its current one, in the package shipping it.
 *
 * @throws {Error} Two instructions of a package state the same former name.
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
      return [
        name,
        createPathResolver(shipped.map(({ entry }) => entry)),
      ] as const;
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
