import type { HookEvents } from "#metalbrain/hooks/types/HookEvents.ts";

/**
 * The condition of each answer to each event, by the answer's name, as sync writes
 * it into a hook's command; an answer left out of its event does not apply.
 */
export type AnswerConditions = {
  readonly [Event in keyof HookEvents]?: Readonly<
    Record<string, HookEvents[Event]["when"]>
  >;
};
