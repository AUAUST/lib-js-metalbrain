import { readFile } from "node:fs/promises";
import { posix } from "node:path";

import { filterMap } from "@auaust/toolkit/array";

import {
  findMetalbrainFact,
  readMetalbrainFact,
  type DocumentHost,
} from "#metalbrain/instructions/form";
import { findTextFile } from "#metalbrain/instructions/operations/findTextFile.ts";
import { findPublishedDocument } from "#metalbrain/instructions/utils/findPublishedDocument.ts";
import { readPackageName } from "#metalbrain/instructions/utils/readPackageName.ts";
import type { MetalbrainFacts } from "#metalbrain/facts";
import type { Filesystem } from "#metalbrain/files";
import type { AgentEntry } from "#metalbrain/instructions/ports";
import type {
  InstructionRegistry,
  PublishedDocument,
  SkillRendering,
} from "#metalbrain/instructions/types";

/**
 * What a project answers the definitions installed in it, naming the documents
 * `published` there, for a reader in the directory of `skill`.
 */
export function createDocumentHost(
  {
    facts,
    instructions,
    filesystem,
    renderAgentLimits,
  }: {
    readonly facts: MetalbrainFacts;
    readonly instructions: InstructionRegistry;
    readonly filesystem: Pick<Filesystem, "exists">;
    renderAgentLimits(agents: readonly AgentEntry[]): string;
  },
  {
    published,
    skill,
  }: {
    readonly published: readonly PublishedDocument[];
    readonly skill?: Pick<SkillRendering, "directory" | "skill"> | undefined;
  },
): DocumentHost {
  const agents = filterMap(instructions, ({ entry, active }) => {
    return entry.kind === "agent" ? { entry, active } : undefined;
  });

  return {
    async readText(text, owner) {
      const shipping = (
        published.find((document) => document.package === owner) ??
        instructions.find(({ reference }) => {
          return readPackageName(reference) === owner;
        })
      );

      if (shipping === undefined) {
        throw new Error(`${owner} contributes no instruction nor document`);
      }

      const { file } = await findTextFile(shipping.origin, text);

      return readFile(file, "utf-8");
    },
    findDocument(reference) {
      return findPublishedDocument(published, reference);
    },
    async hasDocument(reference) {
      const document = findPublishedDocument(published, reference);

      if (document === undefined) {
        return false;
      }

      for (const { entry, active, listSupporting } of instructions) {
        if (entry.kind !== "skill" || !active) {
          continue;
        }

        const supporting = await listSupporting();

        const isRead = supporting.some(({ text }) => {
          return (
            "document" in text &&
            text.package === reference.package &&
            text.document.text === document.text
          );
        });

        if (isRead) {
          return true;
        }
      }

      return false;
    },
    locate(text) {
      // @debt an entry without a folder cannot read a document yet (#48)
      if (skill === undefined) {
        throw new Error(
          `${text} is read by an instruction without a folder, where sync installs no document yet`,
        );
      }

      return `${skill.directory}/${skill.skill}/${posix.basename(text)}.md`;
    },
    findFact: findMetalbrainFact,
    readFact(fact) {
      return readMetalbrainFact(fact, {
        facts,
        agents,
        renderAgentLimits,
      });
    },
    hasExtension({ package: owner, name }) {
      const declared = facts.fragments.declared.get(owner);

      return declared === undefined ? false : declared.get(name);
    },
    hasFile(file) {
      return filesystem.exists(file);
    },
  };
}
