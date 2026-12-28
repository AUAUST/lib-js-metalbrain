import type { HookAnswer } from "#hooks/ports";
import type { HookEvents } from "#hooks/types/HookEvents.ts";

/**
 * What kept an answer, or a part of it, from running.
 */
export interface AnswerFailure extends Pick<
  HookAnswer<keyof HookEvents>,
  "name" | "owner"
> {
  readonly error: unknown;
}
