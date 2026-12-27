import { readFile } from "node:fs/promises";
import { posix } from "node:path";

import { filterMap } from "@auaust/toolkit/array";
import { hasOwn } from "@auaust/toolkit/object";

import { metalbrainFacts } from "#metalbrain/facts/constants";
import { metalbrainPackage } from "#metalbrain/instructions/constants";
import {
  readMetalbrainFact,
  type DocumentHost,
} from "#metalbrain/instructions/form";
import { findTextFile } from "#metalbrain/instructions/operations/findTextFile.ts";
import { readPackageName } from "#metalbrain/instructions/utils/readPackageName.ts";
import type { FactDeclaration, MetalbrainFacts } from "#metalbrain/facts";
import type { Filesystem } from "#metalbrain/files";
import type { AgentEntry } from "#metalbrain/instructions/ports";
import type {
  InstructionRegistry,
  SkillRendering,
} from "#metalbrain/instructions/types";

/**
 * What a project answers the definitions installed in it, for a reader in the
 * directory of `skill`.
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
  skill?: Pick<SkillRendering, "directory" | "skill">,
): DocumentHost {
  const agents = filterMap(instructions, ({ entry, active }) => {
    return entry.kind === "agent" ? { entry, active } : undefined;
  });

  return {
    async readText(text, owner) {
      const shipping = instructions.find(({ reference }) => {
        return readPackageName(reference) === owner;
      });

      if (shipping === undefined) {
        throw new Error(`${owner} contributes no instruction`);
      }

      const { file } = await findTextFile(shipping.origin, text);

      return readFile(file, "utf-8");
    },
    // @debt no package publishes a document yet, so naming one stops the sync (#50)
    findDocument() {},
    hasDocument() {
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
    findFact({ package: owner, name }) {
      const declared: Readonly<
        Record<string, FactDeclaration>
      > = metalbrainFacts;

      return owner === metalbrainPackage && hasOwn(declared, name)
        ? declared[name]
        : undefined;
    },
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
