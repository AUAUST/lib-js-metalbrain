import { readFile } from "node:fs/promises";
import { posix } from "node:path";

import { filterMap } from "@auaust/toolkit/array";

import { mainSharedDirectory } from "#metalbrain/instructions/constants";
import {
  findMetalbrainFact,
  readMetalbrainFact,
  type DocumentHost,
} from "#metalbrain/instructions/form";
import { findTextFile } from "#metalbrain/instructions/operations/findTextFile.ts";
import { findPublishedDocument } from "#metalbrain/instructions/utils/findPublishedDocument.ts";
import { readPackageName } from "#metalbrain/instructions/utils/readPackageName.ts";
import type { BlockFillers } from "#foundation/blocks";
import type { MetalbrainFacts } from "#metalbrain/facts";
import type { Filesystem } from "#metalbrain/files";
import type { AgentEntry } from "#metalbrain/instructions/ports";
import type {
  InstructionRegistry,
  PublishedDocument,
  SkillRendering,
} from "#metalbrain/instructions/types";
import type { File } from "#types";

/**
 * What a project answers the definitions installed in it, naming the documents
 * `published` there, for a reader in the directory of `skill`.
 */
export function createDocumentHost(
  {
    facts,
    instructions,
    filesystem,
    listInstalled,
    renderAgentLimits,
    renderMarkers,
  }: {
    readonly facts: MetalbrainFacts;
    readonly instructions: InstructionRegistry;
    readonly filesystem: Pick<Filesystem, "exists">;
    /**
     * The references of the instructions installed, every active one without it.
     */
    listInstalled?: (() => Promise<ReadonlySet<string>>) | undefined;
    renderAgentLimits(agents: readonly AgentEntry[]): string;
    /**
     * Renders a text written with markers, `fillers` added to the project's.
     */
    renderMarkers(source: File, fillers: BlockFillers): Promise<string>;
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

  function locate(text: string) {
    const directory = skill === undefined
      ? mainSharedDirectory
      : `${skill.directory}/${skill.skill}`;

    return `${directory}/${posix.basename(text)}.md`;
  }

  return {
    async readText(text, owner) {
      const own = published.filter((document) => document.package === owner);

      const shipping = (
        own.at(0) ??
        instructions.find(({ reference }) => {
          return readPackageName(reference) === owner;
        })
      );

      if (shipping === undefined) {
        throw new Error(`${owner} contributes no instruction nor document`);
      }

      const { file } = await findTextFile(shipping.origin, text);

      const hasMarkers = own.some((published) => {
        return (
          published.hasMarkers === true && published.document.text === text
        );
      });

      return hasMarkers
        ? renderMarkers(file, {
            "shared-file": (name = "") => {
              return `\`${locate(posix.basename(name, ".md"))}\``;
            },
          })
        : readFile(file, "utf-8");
    },
    findDocument(reference) {
      return findPublishedDocument(published, reference);
    },
    async hasDocument(reference) {
      const document = findPublishedDocument(published, reference);

      if (document === undefined) {
        return false;
      }

      const installed = await listInstalled?.();

      for (const {
        active,
        reference: reader,
        listSupporting,
      } of instructions) {
        if (!active || installed?.has(reader) === false) {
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
    locate,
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
