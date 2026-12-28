import type { HookVerdict } from "#hooks/types/HookVerdict.ts";

/**
 * What a harness tells once a hook's checks answered: their verdict, or, when
 * the agent goes on, a `notice` shown to the user alone.
 */
export type HookReply =
  | HookVerdict
  | {
      readonly decision: "notice";
      readonly notice: string;
    };
