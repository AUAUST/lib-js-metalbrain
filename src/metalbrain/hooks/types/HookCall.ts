import type { HookTimes } from "#metalbrain/hooks/types/HookTimes.ts";

/**
 * A hook call, as one line of its agent's `.hooks.jsonl` file.
 */
export interface HookCall extends HookTimes {
  /**
   * When its process started, as an ISO date.
   */
  readonly start: string;
  readonly event: string;
  /**
   * The check it ran, which held the agent; without one, it only kept records.
   */
  readonly check?: string;
  readonly tool?: string;
  readonly toolUse?: string;
  readonly transcript?: string;
  readonly outcome: "silent" | "answered" | "failed";
  /**
   * The cause the user is told of, for a subagent at the main session's next hook.
   */
  readonly notified?: string;
}
