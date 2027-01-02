import { findTextFile } from "#instructions/operations/findTextFile.ts";
import { listRegistryDocuments } from "#instructions/utils/listRegistryDocuments.ts";
import { listTextOrigins } from "#instructions/utils/listTextOrigins.ts";
import { readInstructionPath } from "#instructions/utils/readInstructionPath.ts";
import { readPackageName } from "#instructions/utils/readPackageName.ts";
import type { InstructionRegistry } from "#instructions/types";
import type { File } from "#types";

/**
 * The file of the text `reference` names, where its package ships it; none when
 * no package of the registry does.
 */
export async function findReferencedText(
  instructions: InstructionRegistry,
  reference: string,
): Promise<File | undefined> {
  const text = readInstructionPath(reference);

  if (text === undefined) {
    return;
  }

  const owner = readPackageName(reference);

  const origins = listTextOrigins(owner, {
    instructions,
    published: listRegistryDocuments(instructions),
  });

  for (const origin of origins) {
    const found = await findTextFile(origin, text, owner);

    if (found !== undefined) {
      return found.file;
    }
  }
}
