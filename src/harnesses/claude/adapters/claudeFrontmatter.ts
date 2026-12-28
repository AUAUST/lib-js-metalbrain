import { pick } from "@auaust/toolkit/object";

import { validate } from "#foundation/validation";
import { claudeAgentSchema } from "#harnesses/claude/config/schemas/claudeAgentSchema.ts";
import {
  claudeAgentFrontmatterKeys,
  claudeRuntime,
  claudeSkillFrontmatterKeys,
  claudeStopHook,
  claudeThoroughnessHookArgs,
} from "#harnesses/claude/constants";
import { createHookCommand } from "#harnesses/claude/utils/createHookCommand.ts";
import { metalbrainHook } from "#runtimes/constants";
import type { RuntimeFrontmatter } from "#runtimes";

/**
 * Frontmatter of Claude Code's skill and agent files, an agent's holding the
 * thoroughness hook and, when gated, the stop gate.
 */
export const claudeFrontmatter: RuntimeFrontmatter = {
  skill({ name, description, invocation }) {
    return {
      keys: claudeSkillFrontmatterKeys,
      values: {
        name,
        description,
        ...(invocation === "explicit" && { "disable-model-invocation": true }),
      },
    };
  },
  agent(agent, roots) {
    const { gate, thoroughness = "standard", runtimes } = agent;

    const settings = validate(
      claudeAgentSchema,
      runtimes?.[claudeRuntime.name] ?? {},
      `Agent "${agent.name}" entry runtimes.${claudeRuntime.name}`,
    );

    return {
      keys: claudeAgentFrontmatterKeys,
      values: {
        ...pick(agent, "name", "description"),
        ...pick(settings, "model"),
        ...pick(agent, "effort"),
        ...pick(settings, "tools", "disallowedTools"),
        hooks: {
          PreToolUse: [
            {
              matcher: "*",
              hooks: [
                {
                  type: "command",
                  command: createHookCommand(
                    `${claudeThoroughnessHookArgs} ${thoroughness}`,
                    roots,
                    metalbrainHook,
                  ),
                },
              ],
            },
          ],
          ...(gate === true && {
            Stop: [
              {
                hooks: [
                  {
                    type: "command",
                    command: createHookCommand(
                      claudeStopHook.args,
                      roots,
                      claudeStopHook.program,
                    ),
                  },
                ],
              },
            ],
          }),
        },
      },
    };
  },
};
