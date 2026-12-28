import { backlog } from "#metalbrain/backlog/constants";
import {
  loadInstructionInputs,
  type ProjectSource,
} from "#metalbrain/commands";
import {
  addAgentRules,
  getMissingRuleTemplates,
} from "#metalbrain/instructions";
import { agentsFile, rulesDirectory } from "#metalbrain/instructions/constants";
import type { SetupPart } from "#metalbrain/hosting/ports";

/**
 * The shared rules, offered while a default one is missing; the backlog's
 * comes with the backlog.
 */
export function createRulesPart(source: ProjectSource): SetupPart {
  return {
    name: "rules",
    async findMissing() {
      if (!(await source.filesystem.exists(agentsFile))) {
        return;
      }

      const templates = await getMissingRuleTemplates(
        await loadInstructionInputs(source),
      );

      const choices = templates
        .filter(({ name }) => name !== backlog.name)
        .map((template) => {
          return { name: template.name, isDefault: template.default };
        });

      return choices.some(({ isDefault }) => isDefault)
        ? {
            title: `Add shared rules to ${rulesDirectory}/`,
            isDefault: true,
            choices,
          }
        : undefined;
    },
    async install(choices) {
      await addAgentRules(await loadInstructionInputs(source), choices);
    },
  };
}
