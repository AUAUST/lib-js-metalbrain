import { basename } from "node:path";

import { sharedFilesKind } from "#instructions/constants";
import {
  collectReadings,
  listDefinedTexts,
  type InstructionDefinition,
} from "#instructions/form";
import { findTextFile } from "#instructions/operations/findTextFile.ts";
import { findPublishedDocument } from "#instructions/utils/findPublishedDocument.ts";
import { formatTextReference } from "#instructions/utils/formatTextReference.ts";
import { getInstructionPath } from "#instructions/utils/getInstructionPath.ts";
import { readPackageName } from "#instructions/utils/readPackageName.ts";
import { readsBesideSkill } from "#instructions/utils/readsBesideSkill.ts";
import type { InstructionEntry } from "#instructions/ports";
import type { PublishedDocument } from "#instructions/types";

/**
 * What the registry answers of an entry a package defines, nothing when the
 * package ships no text of its body.
 *
 * @throws {Error} It names a document no package publishes.
 */
export async function readDefinedText(
  entry: InstructionEntry,
  definition: InstructionDefinition,
  {
    origin,
    shippedBy,
    published,
  }: {
    readonly origin: URL;
    /**
     * Name of the package shipping the text, that at `origin` without it.
     */
    readonly shippedBy?: string | undefined;
    /**
     * Every document the project's packages publish.
     */
    readonly published: readonly PublishedDocument[];
  },
) {
  const found = await findTextFile([origin], definition.body.text, shippedBy);

  if (found === undefined) {
    return;
  }

  const { file: source, specifier } = found;

  const owner = readPackageName(specifier);

  const documents = collectReadings(definition.body, owner, {
    findDocument: (reference) => findPublishedDocument(published, reference),
  });

  const isBeside = readsBesideSkill(entry);

  function getPath(text: string) {
    return isBeside ? text : `${sharedFilesKind}/${basename(text)}`;
  }

  return {
    source,
    reference: formatTextReference(owner, `${getInstructionPath(entry)}.md`),
    texts: listDefinedTexts(definition.body),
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
              read.package,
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
