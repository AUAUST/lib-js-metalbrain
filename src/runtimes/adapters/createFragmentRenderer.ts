import {
  createSkillFileFiller,
  createWordCapsFiller,
  fillOwners,
  getSharedFiles,
  listInstalledReferences,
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
 * Creates the instruction renderer. A definition renders from its slots; a
 * fragment of the project is written with markers, filtering `@extension`
 * and `@file` blocks and adding `@word-caps`, `@agent-limits`, `@owners`,
 * `@skill-file`, `@shared-file` and `@shared-body` fillers; `@shared-body`
 * inlines a shared file's text.
 */
export function createFragmentRenderer({
  profile,
  instructions,
  fillers: contributed,
  filesystem,
  instructionFiles,
  logs,
  listHelpers,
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
  /**
   * A line on each log the project or a package it lists declares.
   */
  logs: readonly string[];
  /**
   * The packages every machine installs that state when they help.
   */
  listHelpers(): Promise<readonly string[]>;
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
    skill: SkillRendering | undefined,
  ): BlockFillers[string] {
    return async (...args) => {
      shared ??= getSharedFiles({
        fragments: profile.fragments,
        instructions,
      });

      const files = await shared;

      const file = findSharedFile(files, args);

      for (const read of file.reads) {
        skill?.onSharedFile?.(read);
      }

      return renderText(file.text, skill);
    };
  }

  async function render(body: string, source: File, skill?: SkillRendering) {
    const shareable = {
      ...fillers,
      "shared-body": createSharedBodyFiller(skill),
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

  async function renderText(text: InstructionText, skill?: SkillRendering) {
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
        logs,
        listHelpers,
        renderAgentLimits,
      },
      skill,
    );
  }

  return { render, renderText };
}
