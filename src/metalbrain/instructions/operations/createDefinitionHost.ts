import { readFile } from "node:fs/promises";

import type { Registry } from "@auaust/nexus/extensions";

import { builtInInstructions } from "#metalbrain/instructions/builtins";
import { metalbrainPackage } from "#metalbrain/instructions/constants";
import {
  findMetalbrainFact,
  type DefinitionHost,
} from "#metalbrain/instructions/form";
import { findTextFile } from "#metalbrain/instructions/operations/findTextFile.ts";
import { listPublishedDocuments } from "#metalbrain/instructions/operations/listPublishedDocuments.ts";
import { findPublishedDocument } from "#metalbrain/instructions/utils/findPublishedDocument.ts";
import { getPackageName } from "#metalbrain/instructions/utils/getPackageName.ts";
import { listKnownDocuments } from "#metalbrain/instructions/utils/listKnownDocuments.ts";
import type { Contributor } from "#metalbrain/instructions/types";

/**
 * What the packages of `registry`, and metalbrain at `ownRoot`, answer the check
 * of a contributor's definitions, whatever is active or left out.
 */
export function createDefinitionHost<Rule extends { readonly name: string }>(
  registry: Pick<
    Registry<Contributor<Rule>>,
    "extensions" | "leftOut" | "registered"
  >,
  ownRoot: URL,
): DefinitionHost {
  const { extensions } = registry;

  const documents = listKnownDocuments(
    listPublishedDocuments(registry),
    ownRoot,
  );

  const agents = new Set(
    [
      ...builtInInstructions,
      ...registry.registered("agents.instructions").map(({ entry }) => entry),
      ...registry.leftOut("agents.instructions").map(({ entry }) => entry),
    ]
      .filter(({ kind }) => kind === "agent")
      .map(({ name }) => name),
  );

  const roots = new Map([
    [metalbrainPackage, ownRoot],
    ...extensions.map((extension) => {
      return [getPackageName(extension), extension.root] as const;
    }),
  ]);

  return {
    holdsPackage(name) {
      return roots.has(name);
    },
    async readText(text, owner) {
      const root = roots.get(owner);

      if (root === undefined) {
        throw new Error(`${owner} ships no text`);
      }

      const { file } = await findTextFile(root, text);

      return readFile(file, "utf-8");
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
