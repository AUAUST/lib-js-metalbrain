import { isString } from "@auaust/toolkit";
import { values } from "@auaust/toolkit/object";

import { metalbrainPackage } from "#metalbrain/instructions/constants";
import {
  findMetalbrainFact,
  isDocumentReference,
  listUnknownArguments,
  type DocumentCondition,
  type DocumentReference,
  type FactPart,
  type InstructionDefinition,
  type InstructionDocument,
} from "#metalbrain/instructions/form";
import { findPublishedDocument } from "#metalbrain/instructions/utils/findPublishedDocument.ts";
import type { FragmentSources } from "#metalbrain/facts";
import type { PublishedDocument } from "#metalbrain/instructions/types";

interface UnknownName {
  /**
   * What is unknown, as a message names it.
   */
  readonly name: string;
  /**
   * What makes it known.
   */
  readonly remedy: string;
}

function update(name: string): string {
  return `Update ${name}.`;
}

/**
 * What a definition and the documents it names state that no package of the
 * project holds, a condition on a package contributing nothing aside.
 */
export function listUnknownNames(
  definition: InstructionDefinition,
  {
    declared,
    published,
    agents,
  }: {
    readonly declared: FragmentSources["declared"];
    readonly published: readonly PublishedDocument[];
    /**
     * The names of every registered agent.
     */
    readonly agents: ReadonlySet<string>;
  },
): readonly UnknownName[] {
  const unknown = new Map<string, UnknownName>();
  const visited = new Set<InstructionDocument>();

  function add(name: string, remedy: string) {
    unknown.set(name, { name, remedy });
  }

  function checkFact(fact: FactPart) {
    const declaration = findMetalbrainFact(fact);

    if (declaration === undefined) {
      return void add(
        `fact "${fact.name}" of ${fact.package}`,
        update(metalbrainPackage),
      );
    }

    for (const arg of listUnknownArguments(fact, declaration, (name) => {
      return agents.has(name);
    })) {
      if (declaration.args === "agents") {
        add(
          `agent "${arg}" of the fact "${fact.name}"`,
          `Update the package registering the agent "${arg}".`,
        );
      } else {
        add(
          `argument "${arg}" of the fact "${fact.name}"`,
          update(metalbrainPackage),
        );
      }
    }
  }

  function addDocument({ package: owner, document }: DocumentReference) {
    add(
      `document "${document}" of ${owner}`,
      declared.has(owner)
        ? update(owner)
        : `Add ${owner} to the project's extensions.`,
    );
  }

  function checkCondition(test: DocumentCondition) {
    if (test.kind === "file") {
      return;
    }

    const extensions = declared.get(test.package);

    if (extensions === undefined) {
      return;
    }

    if (test.kind === "document") {
      if (findPublishedDocument(published, test) === undefined) {
        addDocument(test);
      }
    } else if (!extensions.has(test.name)) {
      add(`extension "${test.name}" of ${test.package}`, update(test.package));
    }
  }

  function checkDocument(named: InstructionDocument | DocumentReference) {
    const document = isDocumentReference(named)
      ? findPublishedDocument(published, named)
      : named;

    if (document === undefined) {
      if (isDocumentReference(named)) {
        addDocument(named);
      }

      return;
    }

    if (visited.has(document)) {
      return;
    }

    visited.add(document);

    for (const part of values(document.slots ?? {})) {
      switch (part.kind) {
        case "fact": {
          checkFact(part);

          break;
        }

        case "condition": {
          checkCondition(part.test);

          break;
        }

        case "place": {
          checkDocument(part.document);

          break;
        }

        case "read": {
          for (const read of part.documents) {
            checkDocument(read);
          }

          break;
        }

        case "value": {
          break;
        }
      }
    }
  }

  if (definition.kind === "rule") {
    for (const path of definition.paths ?? []) {
      if (!isString(path)) {
        checkFact(path);
      }
    }
  }

  checkDocument(definition.body);

  return [...unknown.values()];
}
