import { attributeHookTime } from "#metalbrain/hooks/utils/attributeHookTime.ts";
import type { AnswerSpan, HookSpan, HookTimes } from "#metalbrain/hooks/types";

/**
 * Where the time of each of a hook call's `answers` went, in whole milliseconds,
 * by the call's `spans`.
 */
export function sumAnswerTimes(
  answers: readonly AnswerSpan[],
  spans: readonly HookSpan[],
): NonNullable<HookTimes["answers"]> {
  return answers.map(({ start, end, name, owner, outcome }) => {
    const parts = attributeHookTime(
      spans.map((span) => {
        return {
          ...span,
          start: Math.max(0, span.start - start),
          end: Math.min(end, span.end) - start,
        };
      }),
      end - start,
    );

    return {
      name,
      owner,
      outcome,
      total: Math.round(end - start),
      parts: {
        node: Math.round(parts.node),
        metalbrain: Math.round(parts.metalbrain),
        config: Math.round(parts.config),
        host: Math.round(parts.host),
        external: Math.round(parts.external),
      },
    };
  });
}
