import { basename } from "node:path";

import {
  collectReadDocuments,
  type InstructionDefinition,
} from "#metalbrain/instructions/form";
import { formatTextReference } from "#metalbrain/instructions/utils/formatTextReference.ts";
import { getInstructionPath } from "#metalbrain/instructions/utils/getInstructionPath.ts";
import { readPackageName } from "#metalbrain/instructions/utils/readPackageName.ts";
import type { InstructionEntry } from "#metalbrain/instructions/ports";
import type { File } from "#types";

/**
 * What the registry answers of an entry a package defines, its body's text found.
 *
 * @throws {Error} It names a document of another package.
 */
export function readDefinedText(
  entry: InstructionEntry,
  definition: InstructionDefinition,
  {
    file: source,
    specifier,
  }: { readonly file: File; readonly specifier: string },
) {
  const owner = readPackageName(specifier);

  const documents = collectReadDocuments(definition.body, owner, {
    findDocument: () => {},
  });

  function getPath(text: string) {
    return entry.kind === "skill"
      ? `${getInstructionPath(entry)}/${basename(text)}`
      : text;
  }

  return {
    text: { document: definition.body, package: owner },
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
            reference: formatTextReference(owner, `${getPath(read.text)}.md`),
            text: { document: read.document, package: read.package },
          };
        }),
      );
    },
  };
}
