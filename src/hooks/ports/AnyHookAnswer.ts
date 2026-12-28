import type { HookAnswer } from "#hooks/ports/HookAnswer.ts";
import type { HookEvents } from "#hooks/types";

/**
 * An answer to any of the events.
 */
export type AnyHookAnswer = {
  [Event in keyof HookEvents]: HookAnswer<Event>;
}[keyof HookEvents];
