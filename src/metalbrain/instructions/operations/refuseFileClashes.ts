import {
  mainSharedDirectory,
  mainSharedFiles,
  metalbrainPackage,
  sharedFilesKind,
} from "#metalbrain/instructions/constants";
import { readsBesideSkill } from "#metalbrain/instructions/utils/readsBesideSkill.ts";
import type { InstructionRegistry } from "#metalbrain/instructions/types";

/**
 * Refuses two documents active definitions read that would install as one file,
 * beside a skill or in the folder every runtime reads.
 *
 * @throws {Error} Naming both.
 */
export async function refuseFileClashes(
  instructions: InstructionRegistry,
): Promise<void> {
  const installed = new Map(
    mainSharedFiles.map((name) => {
      const text = `${sharedFilesKind}/${name.slice(0, -".md".length)}`;

      return [
        `${mainSharedDirectory}/${name}`,
        `${text} of ${metalbrainPackage}`,
      ];
    }),
  );

  for (const { entry, active, text, listSupporting } of instructions) {
    if (!active || !("document" in text)) {
      continue;
    }

    if (entry.kind === "agent" && entry.body !== undefined) {
      continue;
    }

    const directory = readsBesideSkill(entry)
      ? `the directory of the skill "${entry.name}"`
      : mainSharedDirectory;

    for (const { name, text: read } of await listSupporting()) {
      if (!("document" in read)) {
        continue;
      }

      const file = `${directory}/${name}`;
      const document = `${read.document.text} of ${read.package}`;
      const first = installed.get(file) ?? document;

      if (first !== document) {
        throw new Error(
          `Two documents would install as ${name} in ${directory}: ${first} and ${document}`,
        );
      }

      installed.set(file, document);
    }
  }
}
