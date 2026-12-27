import { isString } from "@auaust/toolkit";
import { keys, values } from "@auaust/toolkit/object";

import { describeThrown } from "#foundation/thrown";
import { isDocumentReference } from "#metalbrain/instructions/form/utils/isDocumentReference.ts";
import { parseDocument } from "#metalbrain/instructions/form/utils/parseDocument.ts";
import type { FactDeclaration } from "#metalbrain/facts";
import type { DocumentHost } from "#metalbrain/instructions/form/ports";
import type {
  DocumentNode,
  DocumentPart,
  DocumentReference,
  FactPart,
  InstructionDefinition,
  InstructionDocument,
} from "#metalbrain/instructions/form/types";

function listFactProblems(
  { package: declarer, name, args = [] }: FactPart,
  declaration: FactDeclaration | undefined,
): readonly string[] {
  if (declaration === undefined) {
    return [`names the fact "${name}", which ${declarer} does not declare`];
  }

  const { args: known = [] } = declaration;

  const unknown = known === "agents"
    ? []
    : args.filter((arg) => !known.includes(arg));

  return unknown.length === 0
    ? []
    : [`gives the fact "${name}" the unknown ${unknown.join(", ")}`];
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
    ...(fact?.holds === "list" && isUnjoined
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
  }: {
    readonly fact: FactDeclaration | undefined;
    readonly isStated: boolean;
  },
): readonly string[] {
  if (part === undefined) {
    return [`nothing fills {{${name}}}`];
  }

  return kind === "region"
    ? listRegionProblems(name, part)
    : listSlotProblems(name, part, fact, isStated);
}

function listNamedDocuments(
  part: DocumentPart,
): readonly (InstructionDocument | DocumentReference)[] {
  switch (part.kind) {
    case "place": {
      return [part.document];
    }

    case "read": {
      return part.documents;
    }

    case "condition": {
      return part.test.kind === "document"
        ? [{ package: part.test.package, document: part.test.document }]
        : [];
    }

    default: {
      return [];
    }
  }
}

/**
 * Finds, in the check of the package `owner` defining an instruction, where its
 * definition and its texts disagree and which facts and documents it names that
 * none declares. The texts of other packages are theirs to check.
 */
export async function findDefinitionViolations(
  definition: InstructionDefinition,
  owner: string,
  {
    facts,
    ...host
  }: Pick<DocumentHost, "findDocument" | "readText"> & {
    /**
     * The facts each package declares, by its name.
     */
    readonly facts: Readonly<
      Record<string, Readonly<Record<string, FactDeclaration>>>
    >;
  },
): Promise<readonly string[]> {
  const violations: string[] = [];
  const visited = new Set<InstructionDocument>();

  function findFact({ package: declarer, name }: FactPart) {
    const declared = Object.hasOwn(facts, declarer)
      ? facts[declarer]
      : undefined;

    return declared !== undefined && Object.hasOwn(declared, name)
      ? declared[name]
      : undefined;
  }

  async function checkDocument(
    document: InstructionDocument | DocumentReference,
    report: (problem: string) => void,
  ): Promise<void> {
    if (isDocumentReference(document)) {
      if (host.findDocument(document) === undefined) {
        report(
          `names the document "${document.document}", which ${document.package} does not publish`,
        );
      }

      return;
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

        const problems = listNodeProblems(node, part, {
          isStated: stated.has(name),
          fact: part?.kind === "fact" ? findFact(part) : undefined,
        });

        for (const problem of problems) {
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
        for (const problem of listFactProblems(part, findFact(part))) {
          describe(problem);
        }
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
    for (const path of definition.paths ?? []) {
      if (isString(path)) {
        continue;
      }

      for (const problem of listFactProblems(path, findFact(path))) {
        describePaths(problem);
      }

      if (findFact(path)?.holds === "text") {
        describePaths(`takes the fact "${path.name}", which holds no list`);
      }
    }
  }

  await checkDocument(definition.body, describePaths);

  return violations;
}
