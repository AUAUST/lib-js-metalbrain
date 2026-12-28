import {
  loadInstructionInputs,
  writeAgentFiles,
  type ProjectSource,
} from "#metalbrain/commands";
import { installAgentsFile } from "#metalbrain/instructions";
import { agentsFile } from "#metalbrain/instructions/constants";
import type { SetupPart } from "#metalbrain/hosting/ports";

/**
 * The root instruction file, which every other part needs.
 */
export function createAgentsFilePart(source: ProjectSource): SetupPart {
  return {
    name: "agents-file",
    async findMissing() {
      return (await source.filesystem.exists(agentsFile))
        ? undefined
        : {
            title: `Create ${agentsFile} with the shared agent instructions`,
            isDefault: true,
          };
    },
    async install() {
      await installAgentsFile(await loadInstructionInputs(source));

      await writeAgentFiles(source, { parts: ["instructions"] });
    },
  };
}
