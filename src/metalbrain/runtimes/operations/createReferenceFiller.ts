import { readFile } from "node:fs/promises";
import { posix, resolve } from "node:path";

import { isError } from "@auaust/toolkit/error";

import {
  getRegisteredTemplates,
  getSharedFiles,
  isUnreadReference,
  isWithdrawnReference,
  parseInstruction,
  resolveAgentReference,
  resolveSnippet,
  type FragmentRenderer,
  type InstructionRegistry,
  type InstructionText,
  type UnreadContribution,
} from "#metalbrain/instructions";
import {
  mainSharedDirectory,
  mainSharedFiles,
} from "#metalbrain/instructions/constants";
import { findUnreadSkills } from "#metalbrain/runtimes/operations/findUnreadSkills.ts";
import type { FragmentSources } from "#metalbrain/profile";
import type { AgentRuntime } from "#metalbrain/runtimes/ports";
import type { ReferenceFill } from "#metalbrain/runtimes/types";
import type { Workspace } from "#metalbrain/workspace";
import type { Directory, File } from "#types";

interface ShippedSkill {
  readonly skill: string;
  readonly files: readonly string[];
  readonly shared: readonly string[];
}

async function indexSkills({
  fragments,
  instructions,
}: {
  fragments: FragmentSources;
  instructions: InstructionRegistry;
}): Promise<ReadonlyMap<string, ShippedSkill>> {
  const templates = await getRegisteredTemplates("skill", {
    instructions,
    supporting: true,
  });

  const sharedFiles = await getSharedFiles(fragments);

  const shared = sharedFiles.map(({ name }) => name);

  const skills = new Map<string, ShippedSkill>();

  for (const { name, reference, supporting } of templates) {
    const skill = {
      skill: name,
      files: supporting.map((supported) => supported.name),
      shared,
    };

    for (const shipped of [
      reference,
      ...supporting.map((supported) => supported.reference),
    ]) {
      skills.set(shipped, skill);
    }
  }

  return skills;
}

/**
 * The documents packages define of the active instructions, by the reference
 * their installed blocks name.
 */
async function indexDefined(
  instructions: InstructionRegistry,
): Promise<ReadonlyMap<string, InstructionText>> {
  const texts = new Map<string, InstructionText>();

  for (const instruction of instructions) {
    if (!instruction.active || !("document" in instruction.text)) {
      continue;
    }

    texts.set(instruction.reference, instruction.text);

    for (const { reference, text } of await instruction.listSupporting()) {
      texts.set(reference, text);
    }
  }

  return texts;
}

/**
 * Creates the filler of the `<!-- @reference <reference> -->` blocks of a
 * workspace: the rendered body of the instruction fragment the reference
 * resolves to, or why none resolves. A skill's fragments, or the snippets
 * overriding them, filled in a runtime's skills or agents directory also render
 * `@skill-file` and `@shared-file`.
 */
export function createReferenceFiller({
  workspace: { root, filesystem },
  agents: { snippetsDir },
  fragments,
  instructions,
  unread = [],
  renderer,
  runtimes,
}: {
  workspace: Workspace;
  agents: { readonly snippetsDir: Directory | undefined };
  fragments: FragmentSources;
  instructions: InstructionRegistry;
  unread?: readonly UnreadContribution[];
  renderer: FragmentRenderer;
  runtimes: readonly AgentRuntime[];
}) {
  let texts: ReturnType<typeof indexDefined> | undefined;
  let indexed: ReturnType<typeof indexSkills> | undefined;

  function findRuntimeSkills(file: File): Directory | undefined {
    return runtimes.find(({ skills, agents }) => {
      return [skills, agents].some((directory) => {
        return directory !== undefined && file.startsWith(`${directory}/`);
      });
    })?.skills;
  }

  async function isKept(reference: string, file: File): Promise<boolean> {
    if (unread.length === 0 || isUnreadReference(reference, unread)) {
      return unread.length > 0;
    }

    const place = posix.dirname(file);

    if (place === mainSharedDirectory) {
      const definitions = await (texts ??= indexDefined(instructions));

      return (
        !definitions.has(reference) &&
        !mainSharedFiles.some((name) => name === posix.basename(file))
      );
    }

    const skills = findRuntimeSkills(file);

    if (skills === undefined) {
      return false;
    }

    const kept = await findUnreadSkills(filesystem, skills, unread);

    return kept.has(place);
  }

  /**
   * @throws {Error} The marker names no single reference.
   */
  async function fill(
    args: readonly string[],
    file: File,
  ): Promise<ReferenceFill> {
    const [reference, ...others] = args;

    if (reference === undefined || others.length > 0) {
      throw new Error("Expected a reference");
    }

    if (await isKept(reference, file)) {
      return {
        unresolved: `"${reference}" in ${file} belongs to an instruction left out`,
      };
    }

    const directory = findRuntimeSkills(file);

    if (directory !== undefined) {
      indexed ??= indexSkills({ fragments, instructions });
    }

    const skills = await indexed;

    const shipped = skills?.get(reference);

    const skill = directory === undefined || shipped === undefined
      ? undefined
      : { directory, ...shipped };

    texts ??= indexDefined(instructions);

    const definitions = await texts;

    const defined = definitions.get(reference);

    const isWithdrawn = isWithdrawnReference(reference, instructions);

    if (
      (defined !== undefined || isWithdrawn) &&
      (await resolveSnippet(
        (...paths) => resolve(root, ...paths),
        snippetsDir,
        reference,
      )) === null
    ) {
      return defined === undefined
        ? { unresolved: `No instruction installs "${reference}" in ${file}` }
        : { body: await renderer.renderText(defined, skill) };
    }

    let source: File;

    try {
      source = await resolveAgentReference(
        {
          resolve: (...paths) => resolve(root, ...paths),
          agents: { snippetsDir },
        },
        reference,
        resolve(root, file),
      );
    } catch (error) {
      if (!isError(error)) {
        throw error;
      }

      return { unresolved: error.message };
    }

    const { body } = parseInstruction(await readFile(source, "utf-8"), source);

    return { body: await renderer.render(body, source, skill) };
  }

  return fill;
}
