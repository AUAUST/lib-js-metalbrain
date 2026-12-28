import type { AnswerSpan } from "#metalbrain/hooks/types/AnswerSpan.ts";
import type { HookSpan } from "#metalbrain/hooks/types/HookSpan.ts";
import type { HookTimes } from "#metalbrain/hooks/types/HookTimes.ts";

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
