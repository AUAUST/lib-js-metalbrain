import { quoteShellWord } from "#foundation/shell";
import { claudeHooks } from "#metalbrain/claude/constants";
import type { HookDefinition } from "#metalbrain/claude/types";
import type { HookConditions } from "#metalbrain/runtimes";

/**
 * The hooks sync writes into Claude Code's settings for a project stating
 * `conditions`, each command holding those its checks apply by.
 */
export function listClaudeHooks({
  outputLimit,
  answers,
}: HookConditions): readonly HookDefinition[] {
  return claudeHooks.map((definition) => {
    if (!("condition" in definition)) {
      return definition;
    }

    const { condition, ...hook } = definition;

    if (condition === "outputLimit") {
      return { ...hook, args: `${hook.args} --limit ${outputLimit}` };
    }

    const held = Object.fromEntries(
      condition.map((event) => [event, answers[event]]),
    );

    return {
      ...hook,
      args: `${hook.args} --when ${quoteShellWord(JSON.stringify(held))}`,
    };
  });
}
