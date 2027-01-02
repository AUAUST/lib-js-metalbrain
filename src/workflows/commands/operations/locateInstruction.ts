import { relative } from "node:path";

import {
  findReferencedText,
  locateInstruction as locate,
  readPackageName,
  type InstructionOrigin,
} from "#instructions";
import { projectOwner } from "#instructions/constants";
import { isProjectFile } from "#workflows/commands/operations/isProjectFile.ts";
import { loadInstructionRegistry } from "#workflows/commands/operations/loadInstructionRegistry.ts";
import type { File } from "#types";
import type { ProjectSource } from "#workflows/commands/ports";

/**
 * Where the text of the `@reference` block naming `reference` in `file` of
 * `source`'s project comes from.
 */
export async function locateInstruction(
  source: ProjectSource,
  reference: string,
  file: File,
): Promise<InstructionOrigin> {
  const { root } = source;

  if (readPackageName(reference) === projectOwner) {
    const instructions = await loadInstructionRegistry(source);

    const text = instructions.find((instruction) => {
      return instruction.reference === reference;
    });

    return {
      source: text === undefined ? reference : relative(root, text.source),
      contributor: undefined,
    };
  }

  const shipped = await findReferencedText(
    await loadInstructionRegistry(source),
    reference,
  );

  if (shipped !== undefined && (await isProjectFile(root, shipped))) {
    return { source: reference, contributor: undefined };
  }

  const { snippetsDir } = await source.loadAgents();

  return locate(
    {
      root,
      snippetsDir,
      async isOwned(source) {
        return isProjectFile(root, source);
      },
    },
    reference,
    file,
  );
}
