import { posix, resolve } from "node:path";

import { backlog, backlogRecordIndex } from "#metalbrain/backlog/constants";
import {
  createInstructionFile,
  formatReferenceMarker,
  getRuleReferences,
  getRuleTemplates,
  getSharedFiles,
  isOrphanedReference,
  isSkillFileReference,
  listInstalledReferences,
  listReferenceFiles,
  listStaleSkillFiles,
  readInstructionPath,
  readsBesideSkill,
  removeFileBlocks,
  renameReferences,
  syncFrontmatter,
  type FragmentRenderer,
  type GeneratedFrontmatter,
  type InstructionRegistry,
  type SupportingText,
  type UnreadContribution,
} from "#metalbrain/instructions";
import {
  agentsFile,
  attributionRules,
  mainSharedDirectory,
  mainSharedFiles,
  rulesDirectory,
  sharedFilesKind,
} from "#metalbrain/instructions/constants";
import { writeRecordIndex } from "#metalbrain/records";
import { skillFileName } from "#metalbrain/runtimes/constants";
import { getInstructionTemplates } from "#metalbrain/runtimes/operations/getInstructionTemplates.ts";
import { installProjectInstructions } from "#metalbrain/runtimes/operations/installProjectInstructions.ts";
import { placeSkillFiles } from "#metalbrain/runtimes/operations/placeSkillFiles.ts";
import { listPlacedGlobs } from "#metalbrain/runtimes/utils/listPlacedGlobs.ts";
import type { Filesystem } from "#metalbrain/files";
import type { FragmentSources } from "#metalbrain/profile";
import type { AgentRuntime } from "#metalbrain/runtimes/ports";
import type { HookRoots, ResolvedAgents } from "#metalbrain/runtimes/types";
import type { Workspace } from "#metalbrain/workspace";
import type { File, Globs } from "#types";

async function syncAttributionRules(
  config: {
    filesystem: Filesystem;
    instructions: InstructionRegistry;
    renderer: FragmentRenderer;
  },
  attribution: boolean | undefined,
) {
  if (attribution === undefined) {
    return;
  }

  const wanted = attributionRules[`${attribution}`];
  const unwanted = attributionRules[`${!attribution}`];

  const [
    references,
    templates,
  ] = await Promise.all([getRuleReferences(config), getRuleTemplates(config)]);

  // @debt a project file at the wanted rule's path without its reference silently keeps the rule out; sync could report the conflict
  for (const { name, file, reference, content } of templates) {
    const files = references.get(reference) ?? [];

    if (name === unwanted) {
      for (const found of files) {
        await removeFileBlocks(config.filesystem, found, (block) => {
          return block === reference;
        });
      }
    } else if (
      name === wanted &&
      files.length === 0 &&
      !(await config.filesystem.exists(file))
    ) {
      await config.filesystem.write(file, content);
    }
  }
}

async function removeInactiveBlocks(config: {
  filesystem: Filesystem;
  instructions: InstructionRegistry;
  unread?: readonly UnreadContribution[];
}) {
  const { filesystem, instructions, unread } = config;

  const inactive = new Set(
    instructions
      .filter(({ entry, active }) => {
        return entry.kind === "rule" && !active;
      })
      .map(({ reference }) => reference),
  );

  for (const file of await filesystem.glob(`${rulesDirectory}/**/*.md`)) {
    await removeFileBlocks(filesystem, file, (reference) => {
      return (
        inactive.has(reference) ||
        isOrphanedReference(reference, instructions, unread)
      );
    });
  }

  await removeFileBlocks(filesystem, agentsFile, (reference) => {
    return isOrphanedReference(reference, instructions, unread);
  });
}

async function removeStaleSkillFiles(
  filesystem: Filesystem,
  skillFile: File,
  skill: { reference: string; files: readonly { file: File }[] },
) {
  const installed = await filesystem.read(skillFile);

  if (installed?.includes(formatReferenceMarker(skill.reference)) !== true) {
    return;
  }

  for (const file of await listStaleSkillFiles(filesystem, skillFile, skill)) {
    await removeFileBlocks(filesystem, file, (reference) => {
      return isSkillFileReference(reference, skill.reference);
    });
  }
}

/**
 * The documents installed where every runtime reads them: those active
 * instructions without a directory of their own read, once a block of
 * `instructionFiles` names one of these instructions.
 */
async function listReadDocuments(
  filesystem: Filesystem,
  instructions: InstructionRegistry,
  instructionFiles: Globs,
): Promise<readonly SupportingText[]> {
  const installed = await listInstalledReferences({
    filesystem,
    instructionFiles,
  });

  const read = await Promise.all(
    instructions
      .filter(({ entry, active, text, reference }) => {
        return (
          active &&
          "document" in text &&
          !readsBesideSkill(entry) &&
          installed.has(reference)
        );
      })
      .map(({ listSupporting }) => listSupporting()),
  );

  return read.flat();
}

/**
 * Installs the main session's shared files and the `documents` read from their
 * directory, and removes from it the blocks of those read no more, unless an
 * instruction left out `unread` may read them.
 */
async function installSharedFiles(config: {
  filesystem: Filesystem;
  fragments: FragmentSources;
  renderer: FragmentRenderer;
  documents: readonly SupportingText[];
  unread?: readonly UnreadContribution[];
}) {
  const { filesystem, renderer, unread = [] } = config;

  const shared = await getSharedFiles(config.fragments);

  const wanted = new Map(
    config.documents.map(({ name, reference, text }) => {
      return [
        name,
        { reference, render: () => renderer.renderText(text) },
      ] as const;
    }),
  );

  for (const name of mainSharedFiles) {
    const found = shared.find((file) => file.name === name);

    if (found === undefined) {
      throw new Error(`No origin ships the main session's shared file ${name}`);
    }

    wanted.set(name, {
      reference: found.reference,
      render: () => renderer.render(found.body, found.source),
    });
  }

  for (const file of await filesystem.glob(`${mainSharedDirectory}/*.md`)) {
    const name = posix.basename(file);

    await removeFileBlocks(filesystem, file, (reference) => {
      const path = readInstructionPath(reference);

      return (
        unread.length === 0 &&
        path !== undefined &&
        `${path}.md` === `${sharedFilesKind}/${name}` &&
        wanted.get(name)?.reference !== reference
      );
    });
  }

  for (const [name, { reference, render }] of wanted) {
    const file = `${mainSharedDirectory}/${name}`;

    const installed = await filesystem.read(file);

    if (installed?.includes(formatReferenceMarker(reference)) === false) {
      continue;
    }

    await filesystem.write(
      file,
      createInstructionFile({ reference, body: await render() }),
    );
  }
}

/**
 * Updates the instruction files of a workspace whose agents it lists: the backlog
 * index, attribution rules, the shared files the main session and instructions
 * without a directory read, generated skill and agent files and the frontmatter
 * of the rules. Their `@reference` blocks are filled by `createReferenceFiller`.
 */
export async function updateInstructionFiles(config: {
  workspace: Workspace;
  agents: Pick<ResolvedAgents, "attribution" | "instructionFiles">;
  fragments: FragmentSources;
  instructions: InstructionRegistry;
  /**
   * What stays installed as it is, left out unread.
   */
  unread?: readonly UnreadContribution[];
  renderer: FragmentRenderer;
  runtimes: readonly AgentRuntime[];
  roots: HookRoots;
  /**
   * Where the host sets the option `name`, as messages say it.
   */
  describeOption(name: "preferred"): string;
  /**
   * Told of each file kept in the place of an instruction the project states.
   */
  warn(message: string): void;
}): Promise<void> {
  const { root, filesystem } = config.workspace;

  const instructionFiles = [
    ...config.agents.instructionFiles,
    ...listPlacedGlobs(config.runtimes),
  ];

  await renameReferences(
    filesystem,
    await listReferenceFiles({ filesystem, instructionFiles }),
    config.instructions,
  );

  await placeSkillFiles(config);

  if (await filesystem.exists(backlogRecordIndex)) {
    await writeRecordIndex(filesystem, backlog);
  }

  await syncAttributionRules(
    { filesystem, ...config },
    config.agents.attribution,
  );

  await removeInactiveBlocks({ filesystem, ...config });

  // @debt sync cannot tell a deleted extension default rule from one shipped after the project's init, so an upgrading project gets only a hint and installs the new rule by hand
  const generated: {
    readonly file: File;
    update(current: string): string;
  }[] = [];

  function generate(
    file: File,
    reference: string,
    frontmatter: GeneratedFrontmatter,
  ) {
    generated.push({
      file,
      update(current) {
        if (!current.includes(formatReferenceMarker(reference))) {
          return current;
        }

        return syncFrontmatter(current, frontmatter, resolve(root, file));
      },
    });
  }

  const templates = await getInstructionTemplates(config);

  await installProjectInstructions({
    ...config,
    filesystem,
    instructionFiles,
    templates,
  });

  for (const { files } of templates.agents) {
    for (const { file, content, reference, frontmatter } of files) {
      if (!(await filesystem.exists(file))) {
        await filesystem.write(file, content);
      } else if (frontmatter !== undefined) {
        generate(file, reference, frontmatter);
      }
    }
  }

  for (const template of templates.skills) {
    const { reference, files: skillFiles } = template;

    for (const { file, content, frontmatter, skillFile } of skillFiles) {
      if (posix.basename(file) === skillFileName) {
        await removeStaleSkillFiles(filesystem, file, template);
      }

      if (skillFile !== undefined) {
        const installed = await filesystem.read(skillFile);

        if (installed?.includes(formatReferenceMarker(reference)) === true) {
          await filesystem.write(file, content);
        }
      } else if (frontmatter === undefined) {
        generated.push({
          file,
          update() {
            return content;
          },
        });
      } else {
        generate(file, reference, frontmatter);
      }
    }
  }

  for (const { file, reference, frontmatter } of await getRuleTemplates(
    config,
  )) {
    generate(file, reference, frontmatter);
  }

  for (const { file, update } of generated) {
    const current = await filesystem.read(file);

    if (current !== undefined) {
      await filesystem.write(file, update(current));
    }
  }

  await installSharedFiles({
    ...config,
    filesystem,
    documents: await listReadDocuments(
      filesystem,
      config.instructions,
      instructionFiles,
    ),
  });
}
