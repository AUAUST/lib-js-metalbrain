import { getRunContext } from "@auaust/extendo";
import { dataEntry, lineEntry } from "@auaust/extendo/reports";

import { answerHook } from "#metalbrain/claude/hooks";
import type { HookEvent } from "#metalbrain/claude";

/**
 * Answers the hook `metalbrain hook claude <words>` runs on `event`, `check`
 * naming what holds the agent.
 */
export default async function (
  {
    words,
    event,
    check,
  }: { words: readonly string[]; event: HookEvent; check?: string | undefined },
  answer: Parameters<typeof answerHook>[1],
): Promise<void> {
  const answered = await answerHook(
    {
      command: ["metalbrain", "hook", "claude", ...words],
      event,
      check,
    },
    answer,
  );

  if (answered === undefined) {
    return;
  }

  getRunContext().reporter.log(
    dataEntry(answered.output, [lineEntry(answered.text)]),
  );
}
