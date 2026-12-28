import { createAgentsFilePart } from "#metalbrain/hosting/adapters/createAgentsFilePart.ts";
import { createBacklogPart } from "#metalbrain/hosting/adapters/createBacklogPart.ts";
import { createClaudeSettingsPart } from "#metalbrain/hosting/adapters/createClaudeSettingsPart.ts";
import { createRulesPart } from "#metalbrain/hosting/adapters/createRulesPart.ts";
import type { ProjectSource } from "#metalbrain/commands";
import type { SetupPart } from "#metalbrain/hosting/ports";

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
