import { checkThoroughness, parseToolPayload } from "#metalbrain/claude/hooks";
import { isThoroughnessLevel, measureHookAnswer } from "#metalbrain/hooks";

import answer from "#bin/metalbrain/hook/claude/actions/answer.ts";

export default function ({ level }: { level: string }): Promise<void> {
  return answer(
    {
      words: ["thoroughness"],
      event: "PreToolUse",
      check: "thoroughness",
    },
    async (payload, hook) => {
      if (!isThoroughnessLevel(level)) {
        throw new Error(`Unknown thoroughness level: ${level}`);
      }

      return measureHookAnswer(
        { name: "thoroughness", owner: "core" },
        async () => {
          const context = await checkThoroughness(level)(
            parseToolPayload(payload),
            hook,
          );

          return context === undefined
            ? undefined
            : { decision: "context", context };
        },
      );
    },
  );
}
