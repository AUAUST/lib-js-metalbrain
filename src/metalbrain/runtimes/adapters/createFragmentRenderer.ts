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
} from "#metalbrain/instructions";
import { getAgentDefinitions } from "#metalbrain/runtimes/operations/getAgentDefinitions.ts";
import { renderAgentLimits } from "#metalbrain/runtimes/utils/renderAgentLimits.ts";
import type { BlockFillers } from "#foundation/blocks";
import type { Filesystem } from "#metalbrain/files";
import type { MetalbrainProfile } from "#metalbrain/profile";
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

/**
 * Creates the instruction fragment renderer, filtering `@extension` and `@file`
 * blocks and adding `@word-caps`, `@agent-limits`, `@owners`, `@skill-file`,
 * `@shared-file` and `@shared-body` fillers; `@shared-body` inlines a shared
 * file's body, rendered in its includer's context.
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
      shared ??= getSharedFiles(profile.fragments);

      const files = await shared;

      const [name, ...others] = args;

      const file = files.find((candidate) => candidate.name === name);

      if (name === undefined || others.length > 0 || file === undefined) {
        throw new Error(
          `Expected one shared file: ${
            files.length === 0
              ? "none"
              : files
                  .map((candidate) => {
                    return candidate.name;
                  })
                  .join(", ")
          }`,
        );
      }

      if (inlined.includes(name)) {
        throw new Error(
          `Shared file ${name} inlines itself: ${[...inlined, name].join(" > ")}`,
        );
      }

      return renderInlining(file.body, file.source, [...inlined, name], skill);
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

  async function renderMarkers(source: File, added: BlockFillers) {
    const { body } = parseInstruction(await readFile(source, "utf-8"), source);

    return renderFragment(body, source, conditions, {
      ...fillers,
      "shared-body": createSharedBodyFiller([], undefined),
      ...added,
    });
  }

  async function renderText(text: InstructionText, skill?: SkillRendering) {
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
          renderMarkers,
        },
        skill,
      );
    }

    const {
      body,
    } = parseInstruction(await readFile(text.source, "utf-8"), text.source);

    return render(body, text.source, skill);
  }

  return { render, renderText };
}
