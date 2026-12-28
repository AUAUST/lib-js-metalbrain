import { meetsCondition } from "#metalbrain/hooks/utils/meetsCondition.ts";
import type { AnswerConditions, HookEvents } from "#metalbrain/hooks/types";

/**
 * Whether an answer may apply to this `moment` of `event` by `conditions`; always
 * without them, as only the answers then tell.
 */
export function hasAnswer<Event extends keyof HookEvents>(
  event: Event,
  moment: HookEvents[Event]["moment"],
  conditions: AnswerConditions | undefined,
): boolean {
  return (
    conditions === undefined ||
    Object.values<HookEvents[Event]["when"]>(conditions[event] ?? {}).some(
      (when) => meetsCondition(event, moment, when),
    )
  );
}
