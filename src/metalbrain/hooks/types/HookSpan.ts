import type { HookPart } from "#metalbrain/hooks/types/HookPart.ts";

/**
 * A stretch of a hook call one part took, in milliseconds since its
 * process started.
 */
export interface HookSpan {
  readonly part: Exclude<HookPart, "metalbrain">;
  /**
   * The command or the origin an external part waited for.
   */
  readonly name?: string;
  readonly start: number;
  readonly end: number;
}
