import { posix } from "node:path";

import {
  createInstructionFile,
  formatReferenceMarker,
  getRuleTemplates,
  listInstalledReferences,
  readPackageName,
  type FragmentRenderer,
  type InstructionRegistry,
} from "#metalbrain/instructions";
import { agentsFile, projectOwner } from "#metalbrain/instructions/constants";
import { skillFileName } from "#metalbrain/runtimes/constants";
import type { Filesystem } from "#metalbrain/files";
import type { getInstructionTemplates } from "#metalbrain/runtimes/operations/getInstructionTemplates.ts";
import type { File, Globs } from "#types";

function isOwn({ reference }: { readonly reference: string }): boolean {
  return readPackageName(reference) === projectOwner;
}

interface Installation {
  readonly filesystem: Filesystem;
  readonly instructions: InstructionRegistry;
  readonly renderer: FragmentRenderer;
  readonly templates: Awaited<ReturnType<typeof getInstructionTemplates>>;
  /**
   * The references instruction files already name.
   */
  readonly installed: ReadonlySet<string>;
  warnKept(file: File, kind: string, name: string): void;
}

async function isHandWritten(
  filesystem: Filesystem,
  file: File,
  reference: string,
): Promise<boolean> {
  const content = await filesystem.read(file);

  return (
    content !== undefined && !content.includes(formatReferenceMarker(reference))
  );
}

async function installRules({
  filesystem,
  instructions,
  renderer,
  installed,
  warnKept,
}: Installation) {
  const rules = await getRuleTemplates({ instructions, renderer });

  for (const { name, file, reference, content } of rules.filter(isOwn)) {
    if (installed.has(reference)) {
      continue;
    }

    if (await filesystem.exists(file)) {
      warnKept(file, "rule", name);
    } else {
      await filesystem.write(file, content);
    }
  }
}

async function installSkills({
  filesystem,
  templates,
  warnKept,
}: Installation) {
  const mains = templates.skills.filter(isOwn).flatMap((skill) => {
    return skill.files
      .filter(({ file }) => posix.basename(file) === skillFileName)
      .map(({ file }) => {
        return { ...skill, main: file };
      });
  });

  for (const { main, name, reference, files } of mains) {
    if (await isHandWritten(filesystem, main, reference)) {
      warnKept(main, "skill", name);
    }

    if (await filesystem.exists(main)) {
      continue;
    }

    const beside = files.filter(({ file }) => {
      return file.startsWith(`${posix.dirname(main)}/`);
    });

    for (const { file, content } of beside) {
      if (await filesystem.exists(file)) {
        warnKept(file, "skill", name);
      } else {
        await filesystem.write(file, content);
      }
    }
  }
}

async function reportKeptAgents({
  filesystem,
  templates,
  warnKept,
}: Installation) {
  const files = templates.agents.flatMap((agent) => agent.files).filter(isOwn);

  for (const { file, reference } of files) {
    if (await isHandWritten(filesystem, file, reference)) {
      warnKept(file, "agent", posix.basename(file, ".md"));
    }
  }
}

async function installSections({
  filesystem,
  instructions,
  renderer,
  installed,
}: Installation) {
  for (const { entry, active, reference, text } of instructions.filter(isOwn)) {
    if (!active || entry.kind !== "section" || installed.has(reference)) {
      continue;
    }

    const block = createInstructionFile({
      reference,
      body: await renderer.renderText(text),
    });

    const content = await filesystem.read(agentsFile);

    const current = content?.trimEnd() ?? "";

    await filesystem.write(
      agentsFile,
      current === "" ? block : `${current}\n\n${block}`,
    );
  }
}

/**
 * Installs the active instructions the project states itself, no command adding
 * them, agents aside, which sync writes whoever contributes them. A file written
 * by hand where one installs stays, `warn` told of it.
 */
export async function installProjectInstructions({
  instructionFiles,
  warn,
  ...config
}: Omit<Installation, "installed" | "warnKept"> & {
  readonly instructionFiles: Globs;
  warn(message: string): void;
}): Promise<void> {
  const { filesystem, instructions } = config;

  if (!instructions.some(isOwn)) {
    return;
  }

  const installation = {
    ...config,
    installed: await listInstalledReferences({ filesystem, instructionFiles }),
    warnKept(file: File, kind: string, name: string) {
      warn(
        `${file} is written by hand where the ${kind} "${name}" of \`instructions\` installs: move or delete it`,
      );
    },
  };

  await installRules(installation);

  await installSkills(installation);

  await reportKeptAgents(installation);

  await installSections(installation);
}
