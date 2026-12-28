import { relative } from "node:path";

import { isProjectFile } from "#metalbrain/commands/operations/isProjectFile.ts";
import { loadInstructionRegistry } from "#metalbrain/commands/operations/loadInstructionRegistry.ts";
import {
  locateInstruction as locate,
  readPackageName,
  type InstructionOrigin,
} from "#metalbrain/instructions";
import { projectOwner } from "#metalbrain/instructions/constants";
import type { ProjectSource } from "#metalbrain/commands/ports";
import type { File } from "#types";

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
