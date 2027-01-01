import { posix } from "node:path";
import { isDeepStrictEqual } from "node:util";

import { filterMap } from "@auaust/toolkit/array";

import { builtInDocuments } from "#instructions/builtins";
import {
  mainSharedDirectory,
  mainSharedFiles,
  metalbrainPackage,
} from "#instructions/constants";
import { readsBesideSkill } from "#instructions/utils/readsBesideSkill.ts";
import type { DocumentReading } from "#instructions/form";
import type { InstructionRegistry } from "#instructions/types";

/**
 * Refuses two documents active definitions read that would install as one file,
 * beside a skill or in the folder every runtime reads, one text whose slots are
 * filled in two ways included.
 *
 * @throws {Error} Naming both.
 */
export async function refuseFileClashes(
  instructions: InstructionRegistry,
): Promise<void> {
  const installed = new Map<
    string,
    Pick<DocumentReading, "document" | "package">
  >(
    filterMap(builtInDocuments, ({ text, slots }) => {
      const name = `${posix.basename(text)}.md`;

      return mainSharedFiles.some((file) => file === name)
        ? [
            `${mainSharedDirectory}/${name}`,
            {
              package: metalbrainPackage,
              document: { text, slots },
            },
          ]
        : undefined;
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
      const first = installed.get(file) ?? read;

      if (
        first.package !== read.package ||
        first.document.text !== read.document.text
      ) {
        throw new Error(
          `Two documents would install as ${name} in ${directory}: ${first.document.text} of ${first.package} and ${read.document.text} of ${read.package}`,
        );
      }

      if (!isDeepStrictEqual(first.document.slots, read.document.slots)) {
        throw new Error(
          `${read.document.text} of ${read.package} would install as ${name} in ${directory} with its slots filled in two ways`,
        );
      }

      installed.set(file, read);
    }
  }
}
