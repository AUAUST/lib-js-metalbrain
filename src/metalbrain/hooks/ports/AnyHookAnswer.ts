import type { HookAnswer } from "#metalbrain/hooks/ports/HookAnswer.ts";
import type { HookEvents } from "#metalbrain/hooks/types";

/**
 * An answer to any of the events.
 */
export type AnyHookAnswer = {
  [Event in keyof HookEvents]: HookAnswer<Event>;
}[keyof HookEvents];
