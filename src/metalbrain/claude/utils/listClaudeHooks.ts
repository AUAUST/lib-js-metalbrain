import { quoteShellWord } from "#foundation/shell";
import { claudeHooks } from "#metalbrain/claude/constants";
import type { HookDefinition } from "#metalbrain/claude/types";
import type { HookConditions } from "#metalbrain/runtimes";

/**
 * The hooks sync writes into Claude Code's settings for a project stating
 * `conditions`, each command holding the one its check applies by.
 */
export function listClaudeHooks({
  outputLimit,
  trapWords,
}: HookConditions): readonly HookDefinition[] {
  const options = {
    outputLimit: `--limit ${outputLimit}`,
    trapWords: `--words ${quoteShellWord(trapWords.join(" "))}`,
  } as const satisfies Record<keyof HookConditions, string>;

  return claudeHooks.map((definition) => {
    if (!("condition" in definition)) {
      return definition;
    }

    const { condition, ...hook } = definition;

    return { ...hook, args: `${hook.args} ${options[condition]}` };
  });
}
