import { parseToolPayload, recordCallStart } from "#metalbrain/claude/hooks";
import type { HookHost } from "#metalbrain/commands";

import answer from "#bin/metalbrain/hook/claude/actions/answer.ts";

export default async function (
  host: HookHost,
  check: "guardToolUse" | undefined,
  { words }: { words?: string | undefined },
): Promise<void> {
  if (check !== undefined) {
    const {
      default: hostCheck,
    } = await import("#bin/metalbrain/hook/claude/actions/hostCheck.ts");

    return hostCheck(host, check, "PreToolUse", {
      named: true,
      ...(words === undefined
        ? {}
        : { trapWords: words.split(" ").filter((word) => word !== "") }),
    });
  }

  return answer(
    { words: ["PreToolUse"], event: "PreToolUse" },
    async (payload, context) => {
      await recordCallStart(parseToolPayload(payload), context);
    },
  );
}
