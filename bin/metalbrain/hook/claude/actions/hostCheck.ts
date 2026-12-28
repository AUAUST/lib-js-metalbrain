import type { HookEvent } from "#metalbrain/claude";
import type { HookHost } from "#metalbrain/commands";
import type {
  HookConditions,
  HostCheck,
  HostChecks,
} from "#metalbrain/runtimes";

import answer from "#bin/metalbrain/hook/claude/actions/answer.ts";

async function loadHostCheck(
  { loadClaude }: HookHost,
  check: keyof HostChecks,
  conditions: Partial<HookConditions>,
): Promise<HostCheck> {
  const [
    { createClaudeChecks },
    claude,
  ] = await Promise.all([import("#metalbrain/claude/checks"), loadClaude()]);

  return createClaudeChecks(claude, conditions)[check];
}

/**
 * Runs `check`, named by the command line only when the event runs others too.
 */
export default function (
  host: HookHost,
  check: keyof HostChecks,
  event: HookEvent,
  {
    named = false,
    ...conditions
  }: Partial<HookConditions> & { named?: boolean } = {},
): Promise<void> {
  return answer(
    {
      words: named ? [event, check] : [event],
      event,
      check: named ? check : undefined,
    },
    async (payload, context) => {
      const hostCheck = await loadHostCheck(host, check, conditions);

      return (await hostCheck(payload, context)) ?? undefined;
    },
  );
}
