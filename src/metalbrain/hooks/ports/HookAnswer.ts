import type { HookEvents, HookVerdict } from "#metalbrain/hooks/types";

/**
 * An answer of a tool, the host or metalbrain's core to one event of an agent's
 * run, whichever harness it runs in.
 */
export interface HookAnswer<Event extends keyof HookEvents> {
  /**
   * The one event it waits for.
   */
  readonly event: Event;
  /**
   * Unique among the answers to its event.
   */
  readonly name: string;
  /**
   * Who answers: `host`, `core` or the tool.
   */
  readonly owner: string;
  /**
   * The moments it applies to, every one without it.
   */
  readonly when?: HookEvents[Event]["when"];
  /**
   * Loads what answers, once a moment it applies to comes.
   */
  load(): Promise<
    (
      moment: HookEvents[Event]["moment"],
      context: {
        /**
         * The condition the moment met.
         */
        readonly when: HookEvents[Event]["when"] | undefined;
        /**
         * Reports a part that could not run while the rest still answers.
         */
        fail(error: unknown): void;
      },
    ) => HookVerdict | undefined | Promise<HookVerdict | undefined>
  >;
}
