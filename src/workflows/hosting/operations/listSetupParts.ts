import { createAgentsFilePart } from "#workflows/hosting/adapters/createAgentsFilePart.ts";
import { createBacklogPart } from "#workflows/hosting/adapters/createBacklogPart.ts";
import { createClaudeSettingsPart } from "#workflows/hosting/adapters/createClaudeSettingsPart.ts";
import { createRulesPart } from "#workflows/hosting/adapters/createRulesPart.ts";
import type { ProjectSource } from "#workflows/commands";
import type { SetupPart } from "#workflows/hosting/ports";

/**
 * Every part of the setup of `source`'s project, in the order to install them.
 */
export function listSetupParts(source: ProjectSource): readonly SetupPart[] {
  return [
    createAgentsFilePart(source),
    createRulesPart(source),
    createBacklogPart(source),
    createClaudeSettingsPart(source),
  ];
}
