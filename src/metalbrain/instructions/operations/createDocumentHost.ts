import { readFile } from "node:fs/promises";
import { posix } from "node:path";

import { filterMap } from "@auaust/toolkit/array";

import {
  mainSharedDirectory,
  mainSharedFiles,
} from "#metalbrain/instructions/constants";
import {
  findMetalbrainFact,
  readMetalbrainFact,
  type DocumentHost,
} from "#metalbrain/instructions/form";
import { getTextFile } from "#metalbrain/instructions/operations/getTextFile.ts";
import { findPublishedDocument } from "#metalbrain/instructions/utils/findPublishedDocument.ts";
import { readPackageName } from "#metalbrain/instructions/utils/readPackageName.ts";
import type { BlockFillers } from "#foundation/blocks";
import type { Filesystem } from "#metalbrain/files";
import type { AgentEntry } from "#metalbrain/instructions/ports";
import type {
  InstructionRegistry,
  PublishedDocument,
  SkillRendering,
} from "#metalbrain/instructions/types";
import type { MetalbrainProfile } from "#metalbrain/profile";
import type { File } from "#types";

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
    renderMarkers,
  }: {
    readonly profile: MetalbrainProfile;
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

    return `${directory}/${getFileName(text)}`;
  }

  function isWrittenWithMarkers(text: string, owner: string) {
    return published.some(({ package: publisher, document, hasMarkers }) => {
      return (
        hasMarkers === true && publisher === owner && document.text === text
      );
    });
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

      const file = await getTextFile(shipping.origin, text);

      return isWrittenWithMarkers(text, owner)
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

      const hasMarkers = isWrittenWithMarkers(document.text, reference.package);

      if (
        hasMarkers &&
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

        if (hasMarkers && "source" in read && document.text in readings) {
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
    findFact: findMetalbrainFact,
    readFact(fact) {
      return readMetalbrainFact(fact, {
        profile,
        agents,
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
