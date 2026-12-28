import type { HookPart } from "#metalbrain/hooks/types/HookPart.ts";

/**
 * Where a hook call's time went, in milliseconds.
 */
export interface HookTimes {
  /**
   * From Node's start.
   */
  readonly total: number;
  readonly cpu: number;
  /**
   * Waiting for input, a timer or another process, the processor free for others.
   */
  readonly idle: number;
  /**
   * The machine's load over the last minute, per processor: past 1,
   * processes wait.
   */
  readonly load: number;
  /**
   * Adding up to `total`, each moment counted once.
   */
  readonly parts: Readonly<Record<HookPart, number>>;
  /**
   * Each command and request waited for, some possibly at the same time.
   */
  readonly externals: readonly {
    readonly name: string;
    readonly duration: number;
  }[];
}
