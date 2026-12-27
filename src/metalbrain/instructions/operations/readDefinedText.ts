import { basename } from "node:path";

import { sharedFilesKind } from "#metalbrain/instructions/constants";
import {
  collectReadDocuments,
  type InstructionDefinition,
} from "#metalbrain/instructions/form";
import { findPublishedDocument } from "#metalbrain/instructions/utils/findPublishedDocument.ts";
import { formatTextReference } from "#metalbrain/instructions/utils/formatTextReference.ts";
import { getInstructionPath } from "#metalbrain/instructions/utils/getInstructionPath.ts";
import { readPackageName } from "#metalbrain/instructions/utils/readPackageName.ts";
import { readsBesideSkill } from "#metalbrain/instructions/utils/readsBesideSkill.ts";
import type { InstructionEntry } from "#metalbrain/instructions/ports";
import type { PublishedDocument } from "#metalbrain/instructions/types";
import type { File } from "#types";

/**
 * What the registry answers of an entry a package defines, its body's text found.
 *
 * @throws {Error} It names a document no package publishes.
 */
export function readDefinedText(
  entry: InstructionEntry,
  definition: InstructionDefinition,
  {
    file: source,
    specifier,
    published,
  }: {
    readonly file: File;
    readonly specifier: string;
    /**
     * Every document the project's packages publish.
     */
    readonly published: readonly PublishedDocument[];
  },
) {
  const owner = readPackageName(specifier);

  const documents = collectReadDocuments(definition.body, owner, {
    findDocument: (reference) => findPublishedDocument(published, reference),
  });

  const isBeside = readsBesideSkill(entry);

  const directory = isBeside ? getInstructionPath(entry) : sharedFilesKind;

  function getPath(text: string) {
    return `${directory}/${basename(text)}`;
  }

  return {
    text: {
      document: definition.body,
      package: owner,
      published,
    },
    documentReadings: Object.fromEntries(
      documents.map(({ text, need }) => {
        return [getPath(text), need];
      }),
    ),
    describe() {
      const { description } = definition;

      return Promise.resolve({
        title: "title" in definition ? definition.title : entry.name,
        description,
      });
    },
    listSupporting() {
      return Promise.resolve(
        documents.map((read) => {
          return {
            name: `${basename(read.text)}.md`,
            source,
            reference: formatTextReference(
              isBeside ? owner : read.package,
              `${getPath(read.text)}.md`,
            ),
            text: {
              document: read.document,
              package: read.package,
              published,
            },
          };
        }),
      );
    },
  };
}
