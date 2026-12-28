import type { HookAnswer } from "#metalbrain/hooks/ports";
import type { HookEvents } from "#metalbrain/hooks/types/HookEvents.ts";

/**
 * What kept an answer, or a part of it, from running.
 */
export interface AnswerFailure extends Pick<
  HookAnswer<keyof HookEvents>,
  "name" | "owner"
> {
  readonly error: unknown;
}
