import { isString } from "@auaust/toolkit";
import { values } from "@auaust/toolkit/object";

import { metalbrainPackage } from "#metalbrain/instructions/constants";
import {
  findMetalbrainFact,
  isDocumentReference,
  listNamedDocuments,
  listUnknownArguments,
  type DocumentCondition,
  type DocumentReference,
  type FactPart,
  type InstructionDefinition,
  type InstructionDocument,
} from "#metalbrain/instructions/form";
import { findPublishedDocument } from "#metalbrain/instructions/utils/findPublishedDocument.ts";
import type { PublishedDocument } from "#metalbrain/instructions/types";
import type { FragmentSources } from "#metalbrain/profile";

interface UnknownName {
  /**
   * What is unknown, as a message names it.
   */
  readonly name: string;
  /**
   * What makes it known.
   */
  readonly remedy: string;
  /**
   * Whether the project's choice of packages leaves it out, rather than
   * a version of one.
   */
  readonly isUnlisted: boolean;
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
    unread,
  }: {
    readonly declared: FragmentSources["declared"];
    readonly published: readonly PublishedDocument[];
    /**
     * The names of every registered agent.
     */
    readonly agents: ReadonlySet<string>;
    /**
     * The names of the listed packages left out whole.
     */
    readonly unread: ReadonlySet<string>;
  },
): readonly UnknownName[] {
  const unknown = new Map<string, UnknownName>();
  const visited = new Set<InstructionDocument>();

  function add(name: string, remedy: string, isUnlisted = false) {
    unknown.set(name, {
      name,
      remedy,
      isUnlisted,
    });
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
    const name = `document "${document}" of ${owner}`;

    if (declared.has(owner)) {
      add(name, update(owner));
    } else if (unread.has(owner)) {
      add(name, `What ${owner} contributes is left out too.`);
    } else {
      add(name, `Add ${owner} to the project's extensions.`, true);
    }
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
      if (part.kind === "fact") {
        checkFact(part);
      } else if (part.kind === "condition") {
        checkCondition(part.test);
      }

      for (const inner of listNamedDocuments(part)) {
        checkDocument(inner);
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
