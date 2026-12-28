import { installAgentsFile } from "#instructions";
import { agentsFile } from "#instructions/constants";
import {
  loadInstructionInputs,
  writeAgentFiles,
  type ProjectSource,
} from "#workflows/commands";
import type { SetupPart } from "#workflows/hosting/ports";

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
