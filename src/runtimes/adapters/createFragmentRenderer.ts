import { readFile } from "node:fs/promises";

import {
  createSkillFileFiller,
  createWordCapsFiller,
  fillOwners,
  getSharedFiles,
  listInstalledReferences,
  parseInstruction,
  renderDefinedText,
  renderFragment,
  type FragmentConditions,
  type FragmentRenderer,
  type InstructionRegistry,
  type InstructionText,
  type SkillRendering,
} from "#instructions";
import { getAgentDefinitions } from "#runtimes/operations/getAgentDefinitions.ts";
import { renderAgentLimits } from "#runtimes/utils/renderAgentLimits.ts";
import type { BlockFillers } from "#foundation/blocks";
import type { Filesystem } from "#project/files";
import type { MetalbrainProfile } from "#project/profile";
import type { File, Globs } from "#types";

function createAgentLimitsFiller(
  instructions: InstructionRegistry,
): BlockFillers[string] {
  return (...names) => {
    const agents = getAgentDefinitions(instructions).map(({ entry }) => entry);

    return renderAgentLimits(
      names.length === 0
        ? agents
        : names.flatMap((name) => {
            return agents.filter((agent) => agent.name === name);
          }),
    );
  };
}

function findSharedFile(
  files: Awaited<ReturnType<typeof getSharedFiles>>,
  [name, ...others]: readonly string[],
) {
  const file = files.find((candidate) => candidate.name === name);

  if (file === undefined || others.length > 0) {
    throw new Error(
      `Expected one shared file: ${
        files.length === 0
          ? "none"
          : files.map((candidate) => candidate.name).join(", ")
      }`,
    );
  }

  return file;
}

/**
 * Creates the instruction fragment renderer, filtering `@extension` and `@file`
 * blocks and adding `@word-caps`, `@agent-limits`, `@owners`, `@skill-file`,
 * `@shared-file` and `@shared-body` fillers; `@shared-body` inlines a shared
 * file's text, rendered in its includer's context.
 */
export function createFragmentRenderer({
  profile,
  instructions,
  fillers: contributed,
  filesystem,
  instructionFiles,
}: {
  profile: MetalbrainProfile;
  instructions: InstructionRegistry;
  fillers: BlockFillers;
  filesystem: Filesystem;
  /**
   * Globs of the files holding installed instructions, which a definition testing
   * a document's installation reads; every active one counts without them.
   */
  instructionFiles?: Globs | undefined;
}): FragmentRenderer {
  const fillers: BlockFillers = {
    ...contributed,
    "word-caps": createWordCapsFiller(profile.wordCaps),
    "agent-limits": createAgentLimitsFiller(instructions),
    "owners": () => fillOwners(profile.owners),
  };

  const conditions: FragmentConditions = {
    extensions: profile.fragments.extensions,
    exists: (file) => filesystem.exists(file),
  };

  let shared: ReturnType<typeof getSharedFiles> | undefined;

  function createSharedBodyFiller(
    inlined: readonly string[],
    skill: SkillRendering | undefined,
  ): BlockFillers[string] {
    return async (...args) => {
      shared ??= getSharedFiles({
        fragments: profile.fragments,
        instructions,
      });

      const files = await shared;

      const file = findSharedFile(files, args);
      const { name } = file;

      if (inlined.includes(name)) {
        throw new Error(
          `Shared file ${name} inlines itself: ${[...inlined, name].join(" > ")}`,
        );
      }

      for (const read of file.reads) {
        skill?.onSharedFile?.(read);
      }

      return renderInlined(file.text, [...inlined, name], skill);
    };
  }

  async function renderInlining(
    body: string,
    source: File,
    inlined: readonly string[],
    skill: SkillRendering | undefined,
  ) {
    const shareable = {
      ...fillers,
      "shared-body": createSharedBodyFiller(inlined, skill),
    };

    return renderFragment(
      body,
      source,
      conditions,
      skill === undefined
        ? shareable
        : {
            ...shareable,
            "skill-file": createSkillFileFiller(skill, {
              kind: "supporting",
              files: skill.files,
            }),
            "shared-file": createSkillFileFiller(skill, {
              kind: "shared",
              files: skill.shared,
              onFill: skill.onSharedFile,
            }),
          },
    );
  }

  async function render(body: string, source: File, skill?: SkillRendering) {
    return renderInlining(body, source, [], skill);
  }

  async function renderInlined(
    text: InstructionText,
    inlined: readonly string[],
    skill: SkillRendering | undefined,
  ) {
    if ("document" in text) {
      return renderDefinedText(
        text,
        {
          profile,
          instructions,
          filesystem,
          listInstalled: (
            instructionFiles &&
            (() => {
              return listInstalledReferences({ filesystem, instructionFiles });
            })
          ),
          renderAgentLimits,
        },
        skill,
      );
    }

    const {
      body,
    } = parseInstruction(await readFile(text.source, "utf-8"), text.source);

    return renderInlining(body, text.source, inlined, skill);
  }

  async function renderText(text: InstructionText, skill?: SkillRendering) {
    return renderInlined(text, [], skill);
  }

  return { render, renderText };
}
