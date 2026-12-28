import { readFile } from "node:fs/promises";

import type { Registry } from "@auaust/nexus/extensions";

import { builtInInstructions } from "#metalbrain/instructions/builtins";
import { metalbrainPackage } from "#metalbrain/instructions/constants";
import {
  findMetalbrainFact,
  type DefinitionHost,
} from "#metalbrain/instructions/form";
import { getTextFile } from "#metalbrain/instructions/operations/getTextFile.ts";
import { listPublishedDocuments } from "#metalbrain/instructions/operations/listPublishedDocuments.ts";
import { findPublishedDocument } from "#metalbrain/instructions/utils/findPublishedDocument.ts";
import { getPackageName } from "#metalbrain/instructions/utils/getPackageName.ts";
import { listKnownDocuments } from "#metalbrain/instructions/utils/listKnownDocuments.ts";
import { listReaderPaths } from "#metalbrain/instructions/utils/listReaderPaths.ts";
import type { Contributor } from "#metalbrain/instructions/types";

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

  const contributed = [
    ...registry.registered("agents.instructions"),
    ...registry.leftOut("agents.instructions"),
  ].flatMap(({ entry, formerNames }) => {
    return entry.kind === "document" ? [] : { ...entry, formerNames };
  });

  const instructions = [...builtInInstructions, ...contributed];

  const agents = new Set(
    instructions.filter(({ kind }) => kind === "agent").map(({ name }) => name),
  );

  const roots = new Map([
    [metalbrainPackage, ownRoot],
    ...extensions.map((extension) => {
      return [getPackageName(extension), extension.root] as const;
    }),
  ]);

  return {
    readers: listReaderPaths(instructions),
    holdsPackage(name) {
      return roots.has(name);
    },
    async readText(text, owner) {
      const root = roots.get(owner);

      if (root === undefined) {
        throw new Error(`${owner} ships no text`);
      }

      return readFile(await getTextFile(root, text), "utf-8");
    },
    findDocument(reference) {
      return findPublishedDocument(documents, reference);
    },
    findFact: findMetalbrainFact,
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
