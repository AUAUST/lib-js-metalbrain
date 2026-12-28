import { getRunContext } from "@auaust/extendo";
import { dataEntry, lineEntry } from "@auaust/extendo/reports";

import { answerHook } from "#metalbrain/claude/hooks";
import type { ClaudeHost, HookEvent } from "#metalbrain/claude";
import type { HookHost } from "#metalbrain/commands";
import type { HookContext, HookVerdict } from "#metalbrain/hooks";

/**
 * Answers the hook `metalbrain hook claude <words>` runs on `event`, `check`
 * naming what holds the agent, from `host`'s answers.
 */
export default async function (
  { loadClaude }: HookHost,
  {
    words,
    event,
    check,
  }: { words: readonly string[]; event: HookEvent; check?: string | undefined },
  answer: (
    payload: unknown,
    context: HookContext,
    claude: ClaudeHost,
  ) => Promise<HookVerdict | undefined>,
): Promise<void> {
  const claude = await loadClaude();

  const answered = await answerHook(
    claude,
    {
      command: ["metalbrain", "hook", "claude", ...words],
      event,
      check,
    },
    (payload, context) => {
      return answer(payload, context, claude);
    },
  );

  if (answered === undefined) {
    return;
  }

  getRunContext().reporter.log(
    dataEntry(answered.output, [lineEntry(answered.text)]),
  );
}
