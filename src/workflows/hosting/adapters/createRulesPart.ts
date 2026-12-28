import { addAgentRules, getMissingRuleTemplates } from "#instructions";
import { agentsFile, rulesDirectory } from "#instructions/constants";
import { backlog } from "#tools/records/backlog/constants";
import { loadInstructionInputs, type ProjectSource } from "#workflows/commands";
import type { SetupPart } from "#workflows/hosting/ports";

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
