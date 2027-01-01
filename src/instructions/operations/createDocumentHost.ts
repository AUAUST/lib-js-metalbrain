import { readFile } from "node:fs/promises";
import { posix } from "node:path";

import { filterMap } from "@auaust/toolkit/array";

import {
  mainSharedDirectory,
  mainSharedFiles,
  metalbrainPackage,
  sharedFilesKind,
} from "#instructions/constants";
import { findFact, readFact, type DocumentHost } from "#instructions/form";
import { getTextFile } from "#instructions/operations/getTextFile.ts";
import { findPublishedDocument } from "#instructions/utils/findPublishedDocument.ts";
import { readPackageName } from "#instructions/utils/readPackageName.ts";
import type { AgentEntry } from "#instructions/ports";
import type {
  InstructionRegistry,
  PublishedDocument,
  SkillRendering,
} from "#instructions/types";
import type { Filesystem } from "#project/files";
import type { MetalbrainProfile } from "#project/profile";

function getFileName(text: string): string {
  return `${posix.basename(text)}.md`;
}

/**
 * What a project answers the definitions installed in it, naming the documents
 * `published` there, for a reader in the directory of `skill`.
 */
export function createDocumentHost(
  {
    profile,
    instructions,
    filesystem,
    listInstalled,
    renderAgentLimits,
  }: {
    readonly profile: MetalbrainProfile;
    readonly instructions: InstructionRegistry;
    readonly filesystem: Pick<Filesystem, "exists">;
    /**
     * The references of the instructions installed, every active one without it.
     */
    listInstalled?: (() => Promise<ReadonlySet<string>>) | undefined;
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

  const guides = filterMap(instructions, ({ entry, active }) => {
    return active && entry.kind === "guide" ? entry.name : undefined;
  });

  function locate(text: string) {
    const directory = skill === undefined
      ? mainSharedDirectory
      : `${skill.directory}/${skill.skill}`;

    return `${directory}/${getFileName(text)}`;
  }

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

      return readFile(await getTextFile(shipping.origin, text), "utf-8");
    },
    findDocument(reference) {
      return findPublishedDocument(published, reference);
    },
    async hasDocument(reference) {
      const document = findPublishedDocument(published, reference);

      if (document === undefined) {
        return false;
      }

      if (
        reference.package === metalbrainPackage &&
        mainSharedFiles.some((name) => name === getFileName(document.text))
      ) {
        return true;
      }

      const installed = await listInstalled?.();

      for (const {
        active,
        reference: reader,
        readings,
        text: read,
        listSupporting,
      } of instructions) {
        if (!active || installed?.has(reader) === false) {
          continue;
        }

        if (
          "source" in read &&
          document.text in readings &&
          (posix.dirname(document.text) === sharedFilesKind ||
            readPackageName(reader) === reference.package)
        ) {
          return true;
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
    findFact: (fact) => findFact(fact, profile.facts),
    readFact(fact) {
      return readFact(fact, {
        profile,
        agents,
        guides,
        renderAgentLimits,
      });
    },
    hasExtension({ package: owner, name }) {
      const declared = profile.fragments.declared.get(owner);

      return declared === undefined ? false : declared.get(name);
    },
    hasFile(file) {
      return filesystem.exists(file);
    },
  };
}
