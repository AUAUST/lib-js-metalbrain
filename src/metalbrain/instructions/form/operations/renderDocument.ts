import { isString } from "@auaust/toolkit";

import { describeThrown } from "#foundation/thrown";
import { isDocumentReference } from "#metalbrain/instructions/form/utils/isDocumentReference.ts";
import { joinItems } from "#metalbrain/instructions/form/utils/joinItems.ts";
import { joinPieces } from "#metalbrain/instructions/form/utils/joinPieces.ts";
import { parseDocument } from "#metalbrain/instructions/form/utils/parseDocument.ts";
import { readStatedFact } from "#metalbrain/instructions/form/utils/readStatedFact.ts";
import type { DocumentHost } from "#metalbrain/instructions/form/ports";
import type {
  DocumentCondition,
  DocumentNode,
  DocumentPart,
  DocumentPiece,
  DocumentReference,
  FactPart,
  InstructionDocument,
} from "#metalbrain/instructions/form/types";

function isCode(fact: FactPart, host: DocumentHost): boolean {
  const holds = host.findFact(fact)?.holds;

  return holds === "paths" || holds === "globs";
}

async function testCondition(
  test: DocumentCondition,
  host: DocumentHost,
): Promise<boolean> {
  switch (test.kind) {
    case "extension": {
      const isActive = host.hasExtension(test);

      if (isActive === undefined) {
        throw new Error(`Unknown extension "${test.name}" of ${test.package}`);
      }

      return isActive;
    }

    case "file": {
      return host.hasFile(test.file);
    }

    case "document": {
      return host.hasDocument(test);
    }
  }
}

/**
 * Renders a document defined in `owner`, or a published one, to the Markdown
 * agents read, whichever instruction reads or places it.
 *
 * @throws {Error} Naming the text, when its slots and their fillings disagree,
 * or a document, fact or extension is unknown or missing.
 */
export async function renderDocument(
  document: InstructionDocument | DocumentReference,
  owner: string,
  host: DocumentHost,
  placing: readonly string[] = [],
): Promise<string> {
  function resolve(found: InstructionDocument | DocumentReference) {
    if (!isDocumentReference(found)) {
      return { ...found, owner };
    }

    const published = host.findDocument(found);

    if (published === undefined) {
      throw new Error(
        `Unknown document "${found.document}" of ${found.package}`,
      );
    }

    return { ...published, owner: found.package };
  }

  const { text, slots = {}, owner: holder } = resolve(document);

  const location = `${holder}/${text}`;

  if (placing.includes(location)) {
    throw new Error(
      `${text} places itself: ${[...placing, location].join(" > ")}`,
    );
  }

  function findPart(name: string): DocumentPart {
    const part = Object.hasOwn(slots, name) ? slots[name] : undefined;

    if (part === undefined) {
      throw new Error(`nothing fills {{${name}}}`);
    }

    return part;
  }

  async function fill(name: string): Promise<DocumentPiece> {
    const part = findPart(name);

    function toPiece(filling: string, items = false): DocumentPiece {
      return {
        kind: "fill",
        text: filling,
        items,
      };
    }

    switch (part.kind) {
      case "value": {
        return toPiece(part.value);
      }

      case "place": {
        return toPiece(
          await renderDocument(part.document, holder, host, [
            ...placing,
            location,
          ]),
        );
      }

      case "read": {
        const paths = part.documents.map((read) => {
          const found = isDocumentReference(read)
            ? host.findDocument(read)
            : read;

          if (found === undefined) {
            throw new Error(
              isDocumentReference(read)
                ? `Unknown document "${read.document}" of ${read.package}`
                : `{{${name}}} reads an unknown document`,
            );
          }

          return `\`${host.locate(found.text, isDocumentReference(read) ? read.package : holder)}\``;
        });

        return toPiece(joinItems(paths, part.join), part.join === "lines");
      }

      case "fact": {
        const value = readStatedFact(part, host);

        if (value === undefined) {
          throw new Error(
            `{{${name}}} takes a fact the project does not state`,
          );
        }

        if (isString(value)) {
          return toPiece(value);
        }

        const items = isCode(part, host)
          ? value.map((item) => `\`${item}\``)
          : value;

        return toPiece(joinItems(items, part.join), part.join === "lines");
      }

      case "condition": {
        throw new Error(`{{${name}}} is a condition, which fills no slot`);
      }
    }
  }

  async function isKept(name: string): Promise<boolean> {
    const part = findPart(name);

    switch (part.kind) {
      case "fact": {
        return readStatedFact(part, host) !== undefined;
      }
      case "condition": {
        return testCondition(part.test, host);
      }
      default: {
        throw new Error(`{{#${name}}} takes a condition or a fact`);
      }
    }
  }

  async function render(
    nodes: readonly DocumentNode[],
  ): Promise<readonly DocumentPiece[]> {
    const pieces: DocumentPiece[] = [];

    for (const node of nodes) {
      if (node.kind === "slot") {
        pieces.push(await fill(node.name));
      } else if (node.kind !== "region") {
        pieces.push(node);
      } else if ((await isKept(node.name)) !== node.inverted) {
        pieces.push(...(await render(node.children)));
      }
    }

    return pieces;
  }

  const source = await host.readText(text, holder);

  try {
    return joinPieces(await render(parseDocument(source)));
  } catch (error) {
    throw new Error(`${text}: ${describeThrown(error)}`, { cause: error });
  }
}
