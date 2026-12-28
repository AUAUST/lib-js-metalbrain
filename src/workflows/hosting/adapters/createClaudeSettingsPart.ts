import { claudeSettingsFile } from "#harnesses/claude/constants";
import { agentsFile } from "#instructions/constants";
import { writeAgentFiles, type ProjectSource } from "#workflows/commands";
import type { SetupPart } from "#workflows/hosting/ports";

/**
 * Claude Code's settings, unless the project keeps them itself.
 */
export function createClaudeSettingsPart(source: ProjectSource): SetupPart {
  const { filesystem } = source;

  return {
    name: "claude-settings",
    async findMissing() {
      const { preferred = [], claudeSettings } = await source.loadAgents();

      return preferred.includes("claude") &&
        claudeSettings !== false &&
        (await filesystem.exists(agentsFile)) &&
        !(await filesystem.exists(claudeSettingsFile))
        ? {
            title: `Create ${claudeSettingsFile} with metalbrain's Claude Code hooks`,
            isDefault: true,
          }
        : undefined;
    },
    async install() {
      await writeAgentFiles(source, { parts: ["settings"], settings: true });
    },
  };
}
