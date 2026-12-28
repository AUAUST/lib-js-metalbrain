import { isString } from "@auaust/toolkit";
import { values } from "@auaust/toolkit/object";

import {
  findFact,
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
import type {
  PublishedDocument,
  UnreadContribution,
} from "#metalbrain/instructions/types";
import type { FragmentSources, PackageFacts } from "#metalbrain/profile";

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
    facts,
    published,
    agents,
    unread,
  }: {
    readonly declared: FragmentSources["declared"];
    readonly facts: PackageFacts;
    readonly published: readonly PublishedDocument[];
    /**
     * The names of every registered agent.
     */
    readonly agents: ReadonlySet<string>;
    /**
     * What was left out of the listed packages before.
     */
    readonly unread: readonly UnreadContribution[];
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

  function addLack(name: string, owner: string, fact?: string) {
    const left = unread.find((candidate) => candidate.package === owner);

    if (fact !== undefined && left?.facts?.includes(fact) === true) {
      add(name, `What declares it in ${owner} is left out too.`);
    } else if (declared.has(owner)) {
      add(name, update(owner));
    } else if (left !== undefined && left.paths === undefined) {
      add(name, `What ${owner} contributes is left out too.`);
    } else {
      add(name, `Add ${owner} to the project's extensions.`, true);
    }
  }

  function checkFact(fact: FactPart) {
    const declaration = findFact(fact, facts);

    if (declaration === undefined) {
      return void addLack(
        `fact "${fact.name}" of ${fact.package}`,
        fact.package,
        fact.name,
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
          update(fact.package),
        );
      }
    }
  }

  function addDocument({ package: owner, document }: DocumentReference) {
    addLack(`document "${document}" of ${owner}`, owner);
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
