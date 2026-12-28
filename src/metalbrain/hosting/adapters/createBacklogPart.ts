import {
  backlog,
  backlogRecordIndex,
  scratchpadFile,
  scratchpadPlaceholder,
} from "#metalbrain/backlog/constants";
import {
  loadInstructionInputs,
  writeAgentFiles,
  type ProjectSource,
} from "#metalbrain/commands";
import {
  addAgentRules,
  formatReferenceMarker,
  formatTextReference,
  getMissingRuleTemplates,
} from "#metalbrain/instructions";
import {
  agentsFile,
  endMarker,
  instructionDirectories,
} from "#metalbrain/instructions/constants";
import { writeRecordIndex } from "#metalbrain/records";
import { addAgentSkills, getInstructionTemplates } from "#metalbrain/runtimes";
import type { SetupPart } from "#metalbrain/hosting/ports";

const skills: readonly string[] = ["analysis", "curation"];

/**
 * The shared backlog with its scratchpad, and the section, rule and skills
 * agents keep them by.
 */
export function createBacklogPart(source: ProjectSource): SetupPart {
  const { filesystem, textPackage } = source;

  const section = formatTextReference(
    textPackage.name,
    `${instructionDirectories.section}/${backlog.name}.md`,
  );

  async function lacksInstructions(): Promise<boolean> {
    const inputs = await loadInstructionInputs(source);

    const rules = await getMissingRuleTemplates(inputs);

    if (rules.some(({ name }) => name === backlog.name)) {
      return true;
    }

    const templates = await getInstructionTemplates(inputs);

    const installed = await Promise.all(
      templates.skills
        .filter(({ name }) => skills.includes(name))
        .flatMap(({ files }) => files)
        .map(({ file }) => filesystem.exists(file)),
    );

    return installed.includes(false);
  }

  return {
    name: "backlog",
    async findMissing() {
      const instructions = await filesystem.read(agentsFile);

      if (instructions === undefined) {
        return;
      }

      const isMissing = (
        !instructions.includes(section) ||
        !(await filesystem.exists(backlogRecordIndex)) ||
        !(await filesystem.exists(scratchpadFile)) ||
        (await lacksInstructions())
      );

      return isMissing
        ? {
            title: `Set up the shared backlog in ${backlog.location.directory}/ and the scratchpad in ${scratchpadFile}`,
            isDefault: true,
          }
        : undefined;
    },
    async install() {
      if (!(await filesystem.exists(backlogRecordIndex))) {
        await writeRecordIndex(filesystem, backlog);
      }

      const instructions = (await filesystem.read(agentsFile)) ?? "";

      if (!instructions.includes(section)) {
        await filesystem.write(
          agentsFile,
          `${instructions.trimEnd()}\n\n${formatReferenceMarker(section)}\n${endMarker}\n`,
        );
      }

      if (!(await filesystem.exists(scratchpadFile))) {
        await filesystem.write(
          scratchpadFile,
          `# Scratchpad\n\n<!-- scratchpad-placeholder -->\n\n${scratchpadPlaceholder}\n`,
        );
      }

      const inputs = await loadInstructionInputs(source);

      await addAgentRules(inputs, [backlog.name]);

      await addAgentSkills(inputs, skills);

      await writeAgentFiles(source, { parts: ["instructions"] });
    },
  };
}
