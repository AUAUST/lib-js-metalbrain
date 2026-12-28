import { parseToolPayload, recordCallStart } from "#harnesses/claude/hooks";
import { parseAnswerConditions } from "#hooks";
import type { HookHost } from "#workflows/commands";

import answer from "#bin/metalbrain/hook/claude/actions/answer.ts";

export default async function (
  host: HookHost,
  check: "guardToolUse" | undefined,
  { when }: { when?: string | undefined },
): Promise<void> {
  if (check !== undefined) {
    const {
      default: hostCheck,
    } = await import("#bin/metalbrain/hook/claude/actions/hostCheck.ts");

    return hostCheck(host, check, "PreToolUse", {
      named: true,
      ...(when === undefined ? {} : { answers: parseAnswerConditions(when) }),
    });
  }

  return answer(
    host,
    { words: ["PreToolUse"], event: "PreToolUse" },
    async (payload, context) => {
      await recordCallStart(parseToolPayload(payload), context);
    },
  );
}
