import { unknown as anything, optional, safeParse } from "valibot";

import { closedObjectSchema } from "@auaust/nexus/options";
import { isString } from "@auaust/toolkit";
import { keys, record, values } from "@auaust/toolkit/object";

import { describeThrown } from "#foundation/thrown";
import { isDocumentReference } from "#instructions/form/utils/isDocumentReference.ts";
import { listNamedDocuments } from "#instructions/form/utils/listNamedDocuments.ts";
import { listUnknownArguments } from "#instructions/form/utils/listUnknownArguments.ts";
import { parseDocument } from "#instructions/form/utils/parseDocument.ts";
import type { DefinitionHost } from "#instructions/form/ports";
import type {
  DocumentDefinition,
  DocumentNode,
  DocumentPart,
  DocumentReference,
  FactPart,
  InstructionDefinition,
  InstructionDocument,
} from "#instructions/form/types";
import type { FactDeclaration } from "#project/profile";

/**
 * Why the package `owner` answers nothing of a name: it is unknown itself, or
 * lacks the name, as `lack` says it.
 */
function describeLack(
  owner: string,
  lack: string,
  host: DefinitionHost,
): string {
  return host.holdsPackage(owner)
    ? `which ${owner} does not ${lack}`
    : `of ${owner}, which is not installed or not named to the check`;
}

function listFactProblems(
  fact: FactPart,
  host: DefinitionHost,
): readonly string[] {
  const declaration = host.findFact(fact);

  const { package: declarer, name } = fact;

  if (declaration === undefined) {
    return [
      `names the fact "${name}", ${describeLack(declarer, "declare", host)}`,
    ];
  }

  const unknown = listUnknownArguments(fact, declaration, (agent) => {
    return host.registersAgent(agent);
  });

  return unknown.length === 0
    ? []
    : [`gives the fact "${name}" the unknown ${unknown.join(", ")}`];
}

/**
 * What is wrong with the `readers` a rule names, each unknown one with
 * the closest known.
 */
function listReaderProblems(
  readers: Readonly<Record<string, unknown>>,
  host: DefinitionHost,
): readonly string[] {
  const schema = closedObjectSchema(
    record(
      host.readers.map((path) => {
        return [path, optional(anything())] as const;
      }),
    ),
  );

  return keys(readers).flatMap((reader) => {
    const { issues = [] } = safeParse(schema, { [reader]: readers[reader] });

    return issues.map(({ message }) => message);
  });
}

function listRegionProblems(
  name: string,
  { kind }: DocumentPart,
): readonly string[] {
  return kind === "condition" || kind === "fact"
    ? []
    : [`{{#${name}}} takes a condition or a fact`];
}

function listSlotProblems(
  name: string,
  part: DocumentPart,
  fact: FactDeclaration | undefined,
  isStated: boolean,
): readonly string[] {
  if (part.kind === "condition") {
    return [`{{${name}}} is a condition, which fills no slot`];
  }

  const isUnjoined = !("join" in part) || part.join === undefined;

  if (part.kind === "read" && part.documents.length > 1 && isUnjoined) {
    return [`{{${name}}} reads several documents without a join`];
  }

  return [
    ...(fact?.isOptional === true && !isStated
      ? [
          `{{${name}}} stands outside {{#${name}}}, while a project may leave its fact unstated`,
        ]
      : []),
    ...(fact !== undefined && fact.holds !== "text" && isUnjoined
      ? [`{{${name}}} places a list without a join`]
      : []),
  ];
}

function listNodeProblems(
  { kind, name }: Extract<DocumentNode, { readonly name: string }>,
  part: DocumentPart | undefined,
  {
    fact,
    isStated,
    isGuide,
  }: {
    readonly fact: FactDeclaration | undefined;
    readonly isStated: boolean;
    readonly isGuide: boolean;
  },
): readonly string[] {
  if (part === undefined) {
    return [`nothing fills {{${name}}}`];
  }

  if (isGuide && part.kind === "read") {
    return [
      `{{${name}}} reads a document, which no guide installs: place its text`,
    ];
  }

  return kind === "region"
    ? listRegionProblems(name, part)
    : listSlotProblems(name, part, fact, isStated);
}

/**
 * Finds, in the check of the package `owner` defining an instruction or
 * publishing a document, where its definition and its texts disagree and which
 * facts, documents, extensions and agents it names that none declares. The texts
 * of other packages are theirs to check.
 */
export async function findDefinitionViolations(
  definition: InstructionDefinition | DocumentDefinition,
  owner: string,
  host: DefinitionHost,
): Promise<readonly string[]> {
  const violations: string[] = [];
  const visited = new Set<InstructionDocument>();

  function checkReference(
    reference: DocumentReference,
    report: (problem: string) => void,
  ) {
    if (host.findDocument(reference) === undefined) {
      report(
        `names the document "${reference.document}", ${describeLack(reference.package, "publish", host)}`,
      );
    }
  }

  async function checkDocument(
    document: InstructionDocument | DocumentReference,
    report: (problem: string) => void,
  ): Promise<void> {
    if (isDocumentReference(document)) {
      return void checkReference(document, report);
    }

    if (visited.has(document)) {
      return;
    }

    visited.add(document);

    const { text, slots = {} } = document;

    function describe(problem: string) {
      violations.push(`${text}: ${problem}`);
    }

    let nodes: readonly DocumentNode[];

    try {
      nodes = parseDocument(await host.readText(text, owner));
    } catch (error) {
      return void describe(describeThrown(error));
    }

    const used = new Set<string>();

    function checkNodes(
      within: readonly DocumentNode[],
      stated: ReadonlySet<string>,
    ) {
      for (const node of within) {
        if (node.kind !== "slot" && node.kind !== "region") {
          continue;
        }

        const { name } = node;
        const part = Object.hasOwn(slots, name) ? slots[name] : undefined;

        used.add(name);

        for (const problem of listNodeProblems(node, part, {
          isStated: stated.has(name),
          isGuide: definition.kind === "guide",
          fact: part?.kind === "fact" ? host.findFact(part) : undefined,
        })) {
          describe(problem);
        }

        if (node.kind === "region") {
          checkNodes(
            node.children,
            node.inverted
              ? new Set([...stated].filter((known) => known !== name))
              : new Set([...stated, name]),
          );
        }
      }
    }

    checkNodes(nodes, new Set());

    for (const name of keys(slots)) {
      if (!used.has(name)) {
        describe(`"${name}" fills no slot`);
      }
    }

    for (const part of values(slots)) {
      if (part.kind === "fact") {
        for (const problem of listFactProblems(part, host)) {
          describe(problem);
        }
      }

      if (
        part.kind === "condition" &&
        part.test.kind === "extension" &&
        !host.declaresExtension(part.test)
      ) {
        describe(
          `tests the extension "${part.test.name}", ${describeLack(part.test.package, "declare", host)}`,
        );
      }

      if (part.kind === "condition" && part.test.kind === "document") {
        checkReference(part.test, describe);
      }

      for (const named of listNamedDocuments(part)) {
        await checkDocument(named, describe);
      }
    }
  }

  function describePaths(problem: string) {
    violations.push(
      `${definition.kind} "${definition.name}": \`paths\` ${problem}`,
    );
  }

  if (definition.kind === "rule") {
    for (const problem of listReaderProblems(definition.readers ?? {}, host)) {
      violations.push(
        `rule "${definition.name}": \`readers\` names one neither metalbrain nor a package named to the check holds: ${problem}`,
      );
    }

    for (const path of definition.paths ?? []) {
      if (isString(path)) {
        continue;
      }

      for (const problem of listFactProblems(path, host)) {
        describePaths(problem);
      }

      if (host.findFact(path)?.holds === "text") {
        describePaths(`takes the fact "${path.name}", which holds no list`);
      }
    }
  }

  await checkDocument(
    definition.kind === "document" ? definition : definition.body,
    describePaths,
  );

  return violations;
}
