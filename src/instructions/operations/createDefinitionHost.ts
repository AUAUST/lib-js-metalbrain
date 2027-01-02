import { readFile } from "node:fs/promises";

import { filterMap } from "@auaust/toolkit/array";
import type { Registry } from "@auaust/nexus/extensions";

import {
  getBuiltInOrigin,
  listBuiltInInstructions,
} from "#instructions/builtins";
import { metalbrainPackage } from "#instructions/constants";
import { findFact, type DefinitionHost } from "#instructions/form";
import { getTextFile } from "#instructions/operations/getTextFile.ts";
import { listDeclaredFacts } from "#instructions/operations/listDeclaredFacts.ts";
import { listPublishedDocuments } from "#instructions/operations/listPublishedDocuments.ts";
import { findPublishedDocument } from "#instructions/utils/findPublishedDocument.ts";
import { getPackageName } from "#instructions/utils/getPackageName.ts";
import { isInstruction } from "#instructions/utils/isInstruction.ts";
import { listDistinctOrigins } from "#instructions/utils/listDistinctOrigins.ts";
import { listKnownDocuments } from "#instructions/utils/listKnownDocuments.ts";
import { listReaderPaths } from "#instructions/utils/listReaderPaths.ts";
import type { Contributor } from "#instructions/types";

/**
 * What the packages of `registry`, and metalbrain at `ownRoot`, answer the check
 * of a contributor's definitions, whatever is active or left out.
 */
export function createDefinitionHost(
  registry: Pick<
    Registry<Contributor>,
    "extensions" | "leftOut" | "registered"
  >,
  ownRoot: URL,
): DefinitionHost {
  const { extensions } = registry;

  const documents = listKnownDocuments(
    listPublishedDocuments(registry),
    ownRoot,
  );

  const facts = listDeclaredFacts(registry);

  const contributed = [
    ...registry.registered("agents.instructions"),
    ...registry.leftOut("agents.instructions"),
  ].flatMap(({ entry, formerNames }) => {
    return isInstruction(entry) ? { ...entry, formerNames } : [];
  });

  const instructions = [...listBuiltInInstructions(), ...contributed];

  const agents = new Set(
    instructions.filter(({ kind }) => kind === "agent").map(({ name }) => name),
  );

  const folders = [
    { owner: metalbrainPackage, origin: getBuiltInOrigin(ownRoot) },
    ...extensions.map((extension) => {
      return {
        owner: getPackageName(extension),
        origin: extension.texts ?? extension.root,
      };
    }),
  ];

  return {
    readers: listReaderPaths(instructions),
    holdsPackage(name) {
      return folders.some(({ owner }) => owner === name);
    },
    async readText(text, owner) {
      const origins = listDistinctOrigins(
        filterMap(folders, (folder) => {
          return folder.owner === owner ? folder.origin : undefined;
        }),
      );

      if (origins.length === 0) {
        throw new Error(`${owner} ships no text`);
      }

      return readFile(await getTextFile(origins, text, owner), "utf-8");
    },
    findDocument(reference) {
      return findPublishedDocument(documents, reference);
    },
    findFact: (fact) => findFact(fact, facts),
    registersAgent(name) {
      return agents.has(name);
    },
    declaresExtension({ package: owner, name }) {
      return extensions.some((extension) => {
        return extension.name === name && getPackageName(extension) === owner;
      });
    },
  };
}
