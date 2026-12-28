import type { AnswerSpan } from "#hooks/types/AnswerSpan.ts";
import type { HookSpan } from "#hooks/types/HookSpan.ts";
import type { HookTimes } from "#hooks/types/HookTimes.ts";

/**
 * A hook call as measured, before its time is split between its parts.
 */
export interface HookTrace extends Omit<
  HookTimes,
  "parts" | "externals" | "answers"
> {
  readonly spans: readonly HookSpan[];
  readonly answers?: readonly AnswerSpan[];
}
